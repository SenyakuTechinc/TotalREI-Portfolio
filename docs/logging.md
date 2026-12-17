# Tracing an API request

Start with the x-request-id response header. Match it to requestId in the JSON console event. The interceptor accepts a short identifier or creates a UUID. Treat client identifiers as untrusted correlation hints. A route template replaces the concrete request path.

| Event | Interpretation |
| --- | --- |
| api_request | Handler emitted a result. Inspect statusCode and latencyMs. |
| api_request_failed | Handler raised an exception. HTTP exceptions supply their status. Other failures map to 500. |

The exception filter suppresses internal messages and details on server errors. The interceptor excludes bodies and query strings. Organization and user IDs remain sensitive. Limit access and retention. Guards can reject requests before interception, so this stream alone cannot establish a complete access history.

## Verify locally

Run `npm run db:generate`, `npm run typecheck` and `npm test`. The interceptor spec simulates a 403 while the response still reports 200. Verify a synthetic 500 returns a generic message before deploying. For database integration use a separate disposable test database. Review SECURITY.md before connecting any vendor.
