import { defineConfig, devices } from "@playwright/test";
import { EMPTY_SITE } from "./tests/e2e/routes";

// Three engines (Chromium, WebKit, Firefox), per the CI gate in builder.html
// step 0.4 and TDD §14. Locally this reuses a running server, which must have the
// two variables below (delete .next/cache if it was built without them); in CI it
// builds and serves the production output.
const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Firefox becomes flaky against `next dev` with many parallel workers.
  workers: process.env.CI ? 2 : 3,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
  webServer: [
    { command: "node tests/e2e/stand-in.mjs 3172", url: "http://localhost:3172", reuseExistingServer: !process.env.CI },
    {
      command: process.env.CI ? "npm run build && npm run start" : "npm run dev",
      url: `http://localhost:${PORT}`,
      env: { NEXT_PUBLIC_SUPABASE_URL: "http://localhost:3172", NEXT_PUBLIC_SUPABASE_ANON_KEY: "stand-in" },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    // Started after the build above.
    ...(process.env.CI || process.env.BUILT ? [{ command: "node tests/e2e/empty-server.mjs 3173", url: `${EMPTY_SITE}/en`, reuseExistingServer: !process.env.CI }] : []),
  ],
});
