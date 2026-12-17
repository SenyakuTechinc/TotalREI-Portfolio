import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class DevAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const headerValue = request.headers["x-auth-provider-id"];
    const authProviderId = Array.isArray(headerValue)
      ? headerValue[0]
      : headerValue || "dev-admin";

    const user = await this.prisma.user.findUnique({
      where: { authProviderId: String(authProviderId) },
      include: { organization: true }
    });

    if (!user) {
      throw new UnauthorizedException(
        "No local user found. Run npm run db:seed, then use x-auth-provider-id=dev-admin or dev-rep."
      );
    }

    request.currentUser = user;
    return true;
  }
}
