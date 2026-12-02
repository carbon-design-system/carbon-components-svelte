/**
 * e2e/helpers/host.ts on statius's host mode: one page per file on
 * host.html, where `goto` of a fixture that only mounts one component
 * remounts it in place, reset between tests.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createTest, expect, hostMode } from "statius";

const FIXTURES = join(import.meta.dir, "../fixtures");
const entries = new Map<string, string | null>();
const FIXTURE_IMPORT = /^import \w+ from "\.\/(\w+Fixture)\.svelte";$/gm;
const MOUNT_IMPORT = /^import \{ mount \} from "\.\/mount";$/m;
const COMMENTS = /^\s*\/\/.*$/gm;
const SINGLE_MOUNT = /^mount\(\w+\);$/m;
const FIXTURE_URL = /^\/([\w-]+)\.html(\?.*)?$/;

function fixtureFor(entry: string) {
  if (!entries.has(entry)) {
    let name: string | null = null;
    try {
      const source = readFileSync(join(FIXTURES, `${entry}.ts`), "utf8");
      const imports = [...source.matchAll(FIXTURE_IMPORT)];
      const rest = source
        .replace(FIXTURE_IMPORT, "")
        .replace(MOUNT_IMPORT, "")
        .replace(SINGLE_MOUNT, "")
        .replace(COMMENTS, "")
        .trim();
      if (imports.length === 1 && SINGLE_MOUNT.test(source) && rest === "")
        name = imports[0][1];
    } catch {}
    entries.set(entry, name);
  }
  return entries.get(entry) ?? null;
}

export const test = createTest(
  hostMode({
    page: "/host.html",
    fixture(url) {
      const match = FIXTURE_URL.exec(url);
      const name = match && fixtureFor(match[1]);
      return name ? { name, search: match[2] ?? "" } : null;
    },
  }),
);
if (process.env.E2E_FRAMES_60)
  test.use({
    launchOptions: {
      ignoreDefaultArgs: ["--disable-frame-rate-limit", "--disable-gpu-vsync"],
    },
  });

export { expect };
