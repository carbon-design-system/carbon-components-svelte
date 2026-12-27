// @lists e2e/fixtures/*.html
/**
 * Fixture discovery and the e2e dev server (e2e/dev.ts), for the Playwright
 * perf harnesses (e2e/selector-stats.ts, e2e/transition-perf.ts).
 * Computed-style snapshots and cascade usage run on crassus instead
 * (`crassus capture`, `crassus usage`), over a static build of the same
 * fixtures.
 */
import { type ChildProcess, spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

// Beside this file, not under the working directory: the Svelte 3/4
// harnesses run their tests from tests-svelte3/ and tests-svelte4/.
const FIXTURES_DIR = fileURLToPath(new URL("./fixtures", import.meta.url));

/** Fixture page names (`e2e/fixtures/<name>.html`) containing `only`. */
export async function fixtures(only?: string): Promise<string[]> {
  return (await readdir(FIXTURES_DIR))
    .filter((f) => f.endsWith(".html"))
    .map((f) => f.slice(0, -".html".length))
    .filter((f) => !only || f.includes(only))
    .sort();
}

export async function waitForServer(url: string): Promise<void> {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return;
    } catch {}
    await sleep(200);
  }
  throw new Error(`server at ${url} did not start`);
}

/**
 * Spawns the e2e dev server (unless `url` points at one already running)
 * and waits for it to answer.
 */
export async function startServer(
  port: number,
  url?: string,
): Promise<{ base: string; server?: ChildProcess }> {
  const base = url ?? `http://localhost:${port}`;
  if (url) return { base };
  const server = spawn(
    "bun",
    ["--config=e2e/bunfig.toml", "e2e/dev.ts", "--port", String(port)],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  await waitForServer(base);
  return { base, server };
}

/** The value after `--name` on the command line. */
export function opt(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function iqr(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => s[Math.floor(p * (s.length - 1))];
  return q(0.75) - q(0.25);
}
