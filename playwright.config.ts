import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    // Chromium emulation of an iPhone viewport + touch. Real Safari/WebKit must still be checked on device.
    { name: "iphone-viewport", use: { ...devices["iPhone 14"], browserName: "chromium", channel: "chrome", defaultBrowserType: "chromium" } },
    { name: "android-chrome", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: true,
    env: {
      ALLOW_SANDBOX_IN_PRODUCTION: "true",
      DEV_ADMIN_EMAILS: "admin@example.com",
      PATCHUP_DEV_DB_FILE: "/tmp/patchup-e2e-db.json",
    },
  },
});
