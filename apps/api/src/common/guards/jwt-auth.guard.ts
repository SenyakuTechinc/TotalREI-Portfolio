import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { createRemoteJWKSet, JWTPayload, jwtVerify } from "jose";
import { PrismaService } from "../../prisma/prisma.service";

type ClerkClaims = JWTPayload & {
  org_id?: string;
  org_slug?: string;
  email?: string;
  azp?: string;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private jwks?: ReturnType<typeof createRemoteJWKSet>;

  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const devUser = await this.resolveDevUser(request);
    if (devUser) {
      request.currentUser = devUser;
      return true;
    }

    const token = this.readBearerToken(request.headers.authorization);
    if (!token) throw new UnauthorizedException("Missing Bearer token.");

    const claims = await this.verifyJwt(token);
    if (!claims.sub) throw new UnauthorizedException("JWT subject is missing.");

    const user = await this.prisma.user.findUnique({
      where: { authProviderId: claims.sub },
      include: { organization: true }
    });

    if (!user) {
      throw new UnauthorizedException("No local user is mapped to this Clerk subject.");
    }

    if (
      claims.org_id &&
      user.organization.authProviderOrgId &&
      user.organization.authProviderOrgId !== claims.org_id
    ) {
      throw new UnauthorizedException("JWT organization does not match the local user organization.");
    }

    request.currentUser = user;
    request.authClaims = claims;
    return true;
  }

  private async resolveDevUser(request: { headers: Record<string, string | string[] | undefined> }) {
    if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEV_AUTH !== "true") return null;

    const headerValue = request.headers["x-auth-provider-id"];
    const authProviderId = Array.isArray(headerValue)
      ? headerValue[0]
      : headerValue || process.env.API_DEV_AUTH_PROVIDER_ID || "dev-admin";

    return this.prisma.user.findUnique({
      where: { authProviderId: String(authProviderId) },
      include: { organization: true }
    });
  }

  private readBearerToken(authorization?: string | string[]) {
    const value = Array.isArray(authorization) ? authorization[0] : authorization;
    if (!value?.startsWith("Bearer ")) return null;
    return value.slice("Bearer ".length).trim();
  }

  private async verifyJwt(token: string): Promise<ClerkClaims> {
    const issuer = process.env.CLERK_ISSUER;
    const audience = process.env.CLERK_AUDIENCE || undefined;
    const jwksUrl = process.env.CLERK_JWKS_URL || (issuer ? `${issuer}/.well-known/jwks.json` : undefined);

    if (!jwksUrl) {
      throw new UnauthorizedException("CLERK_JWKS_URL or CLERK_ISSUER must be configured.");
    }

    this.jwks ??= createRemoteJWKSet(new URL(jwksUrl));

    try {
      const verified = await jwtVerify(token, this.jwks, {
        issuer,
        audience
      });
      return verified.payload as ClerkClaims;
    } catch {
      throw new UnauthorizedException("Invalid or expired JWT.");
    }
  }
}
