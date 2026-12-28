// @vitest-environment node
// @depends-on src/**

// A component that loads on demand saves nothing once its host also imports
// it, directly or through another component: the bundler then puts it in the
// first load, and nothing else changes.
import { existsSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";

const SRC = resolve(__dirname, "../src");
const STATIC = /^\s*(?:import|export)\b[^"'`;]*?from\s+["'](\.[^"']+)["']/gm;
const DYNAMIC = /=>\s*import\(["'](\.[^"']+)["']\)/g;

const lazyFiles = Object.keys(import.meta.glob("../src/**/lazy-*.js"))
  .map((file) => resolve(__dirname, file))
  .filter((file) => !file.endsWith("lazy-component.js"));

function targets(file: string, pattern: RegExp) {
  return [...readFileSync(file, "utf8").matchAll(pattern)]
    .map(([, specifier]) => resolve(dirname(file), specifier))
    .filter((path) => existsSync(path));
}

/** Every file that `file` loads at once. */
function firstLoad(file: string, seen = new Set<string>()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const target of targets(file, STATIC)) firstLoad(target, seen);
  return seen;
}

it.each(lazyFiles.map((file) => [relative(SRC, file), file]))(
  "keeps what %s loads out of the first load",
  (_, file) => {
    const loaded = targets(file, DYNAMIC);
    expect(loaded.length).toBeGreaterThan(0);
    const hosts = Object.keys(import.meta.glob("../src/**/*.svelte"))
      .map((host) => resolve(__dirname, host))
      .filter((host) => targets(host, STATIC).includes(file));
    expect(hosts.length).toBeGreaterThan(0);
    for (const host of hosts) {
      const files = firstLoad(host);
      expect(
        loaded
          .filter((path) => path !== host && files.has(path))
          .map((p) => relative(SRC, p)),
      ).toEqual([]);
    }
  },
);
