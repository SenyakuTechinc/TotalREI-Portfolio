import { HttpException, CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { Observable, tap } from "rxjs";

type RequestWithUser = Request & {
  currentUser?: {
    id?: string;
    organizationId?: string;
    role?: string;
  };
};

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithUser>();
    const response = http.getResponse<Response>();
    const startedAt = Date.now();
    const supplied = request.headers["x-request-id"];
    const requestId = typeof supplied === "string" && /^[A-Za-z0-9._-]{1,80}$/.test(supplied)
      ? supplied : randomUUID();
    response.setHeader("x-request-id", requestId);

    const baseLog = () => ({
      requestId,
      method: request.method,
      path: typeof request.route?.path === "string" ? request.route.path : "unmatched",
      organizationId: request.currentUser?.organizationId,
      userId: request.currentUser?.id,
      role: request.currentUser?.role,
      statusCode: response.statusCode,
      latencyMs: Date.now() - startedAt
    });

    return next.handle().pipe(
      tap({
        next: () => {
          console.log(JSON.stringify({ level: "info", event: "api_request", ...baseLog() }));
        },
        error: (error: unknown) => {
          const errorName = error instanceof Error ? error.name : "UnknownError";
          console.error(JSON.stringify({ level: "error", event: "api_request_failed", errorName, ...baseLog(), statusCode: error instanceof HttpException ? error.getStatus() : 500 }));
        }
      })
    );
  }
}
