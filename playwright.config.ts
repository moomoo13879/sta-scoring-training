import { defineConfig } from "@playwright/test";

// End-to-end tests run against a local Supabase stack (`npx supabase start`)
// and the app on http://localhost:3000. See docs/TESTING.md.
export default defineConfig({
  testDir: "tests/end-to-end",
  timeout: 60_000,
  workers: 1,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    channel: process.env.E2E_BROWSER_CHANNEL ?? "chrome",
    trace: "retain-on-failure",
  },
});
