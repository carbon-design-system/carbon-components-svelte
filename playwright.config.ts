import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: process.env.CI ? 4 : undefined,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // A test that passes only on a retry fails the push to master, which runs
  // every test, so a flake shows up there instead of hiding for weeks. Pull
  // requests keep the retries, so an unrelated flake can't block them.
  failOnFlakyTests: process.env.GITHUB_EVENT_NAME === "push",
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: "http://localhost:4173",
  },
  // CI runs every test in Chromium and a few in WebKit (the test-e2e-webkit
  // job in checks.yml), each through `--project`.
  projects: process.env.CI
    ? [
        { name: "chromium", use: { ...devices["Desktop Chrome"] } },
        { name: "webkit", use: { ...devices["Desktop Safari"] } },
      ]
    : [
        { name: "chromium", use: { ...devices["Desktop Chrome"] } },
        { name: "firefox", use: { ...devices["Desktop Firefox"] } },
        { name: "webkit", use: { ...devices["Desktop Safari"] } },
      ],
  webServer: {
    // In CI, serve a production build via `vite preview`: bundled static assets
    // load far faster and with less variance than the dev server, which
    // transforms modules on demand through a single process. Locally, keep the
    // dev server for fast iteration (HMR, no build step).
    command: process.env.CI
      ? "bunx vite build --config e2e/vite.config.ts && bunx vite preview --config e2e/vite.config.ts --port 4173 --strictPort"
      : "bunx vite --config e2e/vite.config.ts --port 4173",
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
});
