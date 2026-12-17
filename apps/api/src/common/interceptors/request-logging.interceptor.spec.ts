import { describe, it, expect, vi } from "vitest";
import { ForbiddenException, type ExecutionContext } from "@nestjs/common";
import { throwError } from "rxjs";
import { RequestLoggingInterceptor } from "./request-logging.interceptor";

describe("request logging", () => {
  it("reports the exception status and keeps untrusted data out of logs", () => {
    const response = { statusCode: 200, setHeader: vi.fn() };
    const request = { headers: { "x-request-id": "private value" }, path: "/users/private", route: { path: "/users/:id" } };
    const context = { switchToHttp: () => ({ getRequest: () => request, getResponse: () => response }) } as unknown as ExecutionContext;
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      new RequestLoggingInterceptor().intercept(context, {
        handle: () => throwError(() => new ForbiddenException("private error"))
      }).subscribe({ error: () => {} });
      const line = spy.mock.calls[0][0];
      expect(JSON.parse(line)).toMatchObject({ statusCode: 403, path: "/users/:id" });
      expect(line).not.toContain("private");
    } finally { spy.mockRestore(); }
  });
});
