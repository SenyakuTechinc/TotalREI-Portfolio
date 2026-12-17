import { defineConfig, devices } from "@playwright/test";

const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry"
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ],
  webServer: databaseUrl
    ? [
        {
          command:
            "npm run dev -w @totalrei/api",
          url: "http://127.0.0.1:4000/api/v1/health",
          reuseExistingServer: true,
          timeout: 120_000,
          env: {
            DATABASE_URL: databaseUrl,
            ALLOW_DEV_AUTH: "true",
            WEB_ORIGIN: "http://127.0.0.1:3000,http://localhost:3000",
            API_PORT: "4000",
            RATE_LIMIT_MAX: "1000",
            MAPS_PROVIDER: "fake",
            VOICE_PROVIDER: "fake",
            AI_PROVIDER: "fake",
            STORAGE_PROVIDER: "mock",
            QUEUE_PROVIDER: "memory"
          }
        },
        {
          command:
            "npm run dev -w @totalrei/web -- --hostname 127.0.0.1 --port 3000",
          url: "http://127.0.0.1:3000/dashboard",
          reuseExistingServer: true,
          timeout: 120_000,
          env: {
            NEXT_PUBLIC_API_URL: "http://127.0.0.1:4000/api/v1",
            NEXT_PUBLIC_ALLOW_DEV_AUTH: "true",
            NEXT_PUBLIC_USE_SAMPLE_DATA: "false"
          }
        }
      ]
    : undefined
});
