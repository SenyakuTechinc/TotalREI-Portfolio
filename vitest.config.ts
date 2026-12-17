import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["apps/api/src/**/*.spec.ts", "apps/api/test/**/*.spec.ts"],
    exclude: ["**/dist/**", "tests/e2e/**", "node_modules/**"]
  }
});
