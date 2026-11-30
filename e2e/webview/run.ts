/**
 * Runs e2e tests under `bun test` on the WebView harness, as `playwright test`
 * does: starts the fixture server unless one already listens on `E2E_PORT`
 * (4173), then passes every argument through to `bun test`.
 *
 *   bun e2e/webview/run.ts ./e2e/tabs.test.ts
 *   E2E_PORT=4391 bun e2e/webview/run.ts --parallel=2 ./e2e/
 */
import { join } from "node:path";

const root = join(import.meta.dir, "../..");
const port = Number(process.env.E2E_PORT ?? 4173);
const url = `http://localhost:${port}/host.html`;

async function listening() {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

let server: Bun.Subprocess | undefined;
if (!(await listening())) {
  // As playwright.config.ts: CI serves a build, a local run the dev server.
  if (process.env.CI) {
    const build = Bun.spawnSync(["bun", "e2e/build.ts"], {
      cwd: root,
      stdio: ["ignore", "inherit", "inherit"],
    });
    if (build.exitCode !== 0) process.exit(build.exitCode ?? 1);
  }
  server = Bun.spawn(
    process.env.CI
      ? ["bun", "e2e/serve.ts", "--port", String(port)]
      : [
          "bun",
          "--config=e2e/bunfig.toml",
          "e2e/dev.ts",
          "--port",
          String(port),
        ],
    { cwd: root, stdout: "ignore", stderr: "inherit" },
  );
  const deadline = Date.now() + 60_000;
  while (!(await listening())) {
    if (server.exitCode !== null || Date.now() > deadline) {
      server.kill();
      console.error(`The fixture server did not start on port ${port}.`);
      process.exit(1);
    }
    await Bun.sleep(100);
  }
}

/** `--parallel` as bun test reads it: N, or the core count when bare. */
function workers(args: string[]) {
  for (const arg of args) {
    if (arg === "--parallel") return navigator.hardwareConcurrency;
    if (arg.startsWith("--parallel=")) return Number(arg.slice(11));
  }
  return 1;
}

const tests = Bun.spawn(
  ["bun", "--config=e2e/webview/bunfig.toml", "test", ...process.argv.slice(2)],
  {
    cwd: root,
    stdio: ["inherit", "inherit", "inherit"],
    env: {
      ...process.env,
      E2E_PORT: String(port),
      // For testInfo.config.workers; bun test runs files serially without it.
      E2E_WORKERS: String(workers(process.argv.slice(2))),
    },
  },
);
const code = await tests.exited;
server?.kill();
await server?.exited;
process.exit(code);
