import { defineConfig, devices } from "@playwright/test";

// The fixture server's port. Another checkout's server may already hold
// 4173, and a local run would reuse it: `E2E_PORT` picks another.
const port = Number(process.env.E2E_PORT ?? 4173);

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
  reporter: process.env.CI
    ? [
        ["list"],
        ["github"],
        // CI's e2e jobs set the path, for bivium to record durations from.
        ...(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE ? [["json"] as const] : []),
      ]
    : "list",
  use: {
    baseURL: `http://localhost:${port}`,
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
    // In CI, build the fixtures once (e2e/build.ts) and serve the output
    // (e2e/serve.ts): bundled static assets load far faster and with less
    // variance than a dev server, which bundles each page when first asked
    // for, in the process the browser workers compete with for CPU.
    // Locally, Bun's dev server (e2e/dev.ts) skips the build, rebundles a
    // page after an edit, and keeps Svelte's development checks.
    command: process.env.CI
      ? `bun e2e/build.ts && bun e2e/serve.ts --port ${port}`
      : `bun --config=e2e/bunfig.toml e2e/dev.ts --port ${port}`,
    port,
    reuseExistingServer: !process.env.CI,
  },
});
