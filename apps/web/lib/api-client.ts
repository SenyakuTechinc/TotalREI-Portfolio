export const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export function apiHeaders(init?: HeadersInit) {
  const headers = new Headers(init);
  const devAuthEnabled =
    process.env.NEXT_PUBLIC_ALLOW_DEV_AUTH === "true" ||
    process.env.NODE_ENV === "development";

  if (devAuthEnabled && !headers.has("authorization")) {
    headers.set("x-auth-provider-id", process.env.NEXT_PUBLIC_DEV_AUTH_PROVIDER_ID ?? "dev-admin");
  }

  return headers;
}

export function useSampleData() {
  return process.env.NEXT_PUBLIC_USE_SAMPLE_DATA === "true";
}
