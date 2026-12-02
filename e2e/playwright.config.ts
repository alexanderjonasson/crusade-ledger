import { defineConfig, devices } from "@playwright/test";

// The web app (built with `npm run build-app`) is served on 8095 and talks to
// a test API on 5055 that has its own in-memory database. Both are started
// here and stopped after the run; nothing real is ever touched.
const API_PORT = 5055;
const APP_PORT = 8095;

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm --prefix ../warhammer_api run e2e-server",
      url: `http://127.0.0.1:${API_PORT}/api/factions`,
      env: { PORT: String(API_PORT) },
      timeout: 180_000,
      reuseExistingServer: false,
      stdout: "pipe",
    },
    {
      // -s sends unknown paths such as /shared/<id> to index.html
      command: `npx serve -s .app -l ${APP_PORT}`,
      url: `http://127.0.0.1:${APP_PORT}`,
      timeout: 60_000,
      reuseExistingServer: false,
    },
  ],
});
