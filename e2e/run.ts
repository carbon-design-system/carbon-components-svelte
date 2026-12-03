/**
 * Runs e2e tests under statius (`bun test` driving Chromium over CDP,
 * or WebKit over its pipe): starts the fixture server unless one already
 * listens on `E2E_PORT` (4173), then passes every argument through.
 *
 *   bun e2e/run.ts ./e2e/tabs.test.ts
 *   E2E_PORT=4391 bun e2e/run.ts --workers 2 ./e2e/
 *   bun e2e/run.ts --browser webkit -t @webkit ./e2e/modal.test.ts
 */
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const port = Number(process.env.E2E_PORT ?? 4173);
const baseUrl = `http://localhost:${port}`;

// CI serves a build, a local run the dev server, which rebundles a page
// after an edit and keeps Svelte's development checks.
if (process.env.CI) {
  const build = Bun.spawnSync(["bun", "e2e/build.ts"], {
    cwd: root,
    stdio: ["ignore", "inherit", "inherit"],
  });
  if (build.exitCode !== 0) process.exit(build.exitCode ?? 1);
}
const serve = process.env.CI
  ? `bun e2e/serve.ts --port ${port}`
  : `bun --config=e2e/bunfig.toml e2e/dev.ts --port ${port}`;

const tests = Bun.spawn(
  [
    "bun",
    "x",
    "statius",
    "test",
    "--config=e2e/bunfig.toml",
    "--base-url",
    baseUrl,
    "--serve",
    serve,
    // Locally, lease Chromium from statius's machine-wide daemon, which keeps
    // browsers, host pages and the fixture server warm between runs and
    // caps every run on the machine at 2 browsers. CI runs once per job, so
    // it starts its own. E2E_DAEMON=0 opts out; `bunx statius daemon stop`
    // ends it.
    ...(process.env.CI || process.env.E2E_DAEMON === "0" ? [] : ["--daemon"]),
    ...process.argv.slice(2),
  ],
  {
    cwd: root,
    stdio: ["inherit", "inherit", "inherit"],
    env: {
      ...process.env,
      STATIUS_TEST_TIMEOUT: process.env.E2E_TEST_TIMEOUT ?? "30000",
    },
  },
);
process.exit(await tests.exited);
