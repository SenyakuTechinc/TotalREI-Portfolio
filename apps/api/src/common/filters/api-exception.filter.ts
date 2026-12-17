import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus
} from "@nestjs/common";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const raw = exception instanceof HttpException ? exception.getResponse() : null;

    const message =
      typeof raw === "object" && raw && "message" in raw
        ? Array.isArray(raw.message)
          ? raw.message.join(", ")
          : String(raw.message)
        : exception instanceof Error
          ? exception.message
          : "Unexpected server error";

    response.status(status).json({
      error: {
        code: this.codeFor(status),
        message: status >= 500 ? "Unexpected server error" : message,
        details: status < 500 && typeof raw === "object" && raw ? raw : {}
      }
    });
  }

  private codeFor(status: number) {
    if (status === HttpStatus.BAD_REQUEST) return "VALIDATION_ERROR";
    if (status === HttpStatus.UNAUTHORIZED) return "UNAUTHORIZED";
    if (status === HttpStatus.FORBIDDEN) return "FORBIDDEN";
    if (status === HttpStatus.NOT_FOUND) return "NOT_FOUND";
    if (status === HttpStatus.CONFLICT) return "CONFLICT";
    return "SERVER_ERROR";
  }
}
