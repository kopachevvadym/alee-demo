import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests run against the production build (vite preview).
 * Set PW_CHROME=/path/to/chrome to use an installed Chrome instead of
 * Playwright's bundled browser (`npx playwright install chromium`).
 */
const executablePath = process.env.PW_CHROME;
const launchOptions = { executablePath, args: ["--enable-unsafe-swiftshader"] };

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions } },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions } },
  ],
});
