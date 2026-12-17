import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { json, Request, Response, urlencoded } from "express";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./common/filters/api-exception.filter";
import { RequestLoggingInterceptor } from "./common/interceptors/request-logging.interceptor";
import { ResponseEnvelopeInterceptor } from "./common/interceptors/response-envelope.interceptor";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const allowedOrigins = parseAllowedOrigins(process.env.WEB_ORIGIN);
  if (process.env.NODE_ENV === "production" && allowedOrigins.length === 0) {
    throw new Error("WEB_ORIGIN must be configured in production.");
  }

  app.use(json({ limit: process.env.REQUEST_BODY_LIMIT ?? "1mb", verify: captureRawBody }));
  app.use(urlencoded({ extended: true, limit: process.env.REQUEST_BODY_LIMIT ?? "1mb", verify: captureRawBody }));

  app.enableCors({
    origin: allowedOrigins.length ? allowedOrigins : ["http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true
  });

  app.setGlobalPrefix("api/v1");
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true
    })
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalInterceptors(new RequestLoggingInterceptor(), new ResponseEnvelopeInterceptor());

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
}

bootstrap();

function parseAllowedOrigins(value?: string) {
  return (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function captureRawBody(request: Request & { rawBody?: Buffer }, _response: Response, buffer: Buffer) {
  if (buffer.length) request.rawBody = Buffer.from(buffer);
}
