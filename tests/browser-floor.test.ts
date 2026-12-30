// @vitest-environment node
// @reads src/**/*.svelte
// @depends-on src/**
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SRC = join(import.meta.dirname, "../src");
const LOOKBEHIND = /\(\?<[=!]/;

// Safari has lookbehind from 16.4, and the floor is 15.4. In an older one it is
// a syntax error, so the whole module doesn't load. Bun and the type checker
// don't tell.
it("no script has a regex lookbehind", () => {
  const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((name) => /\.(js|svelte)$/.test(name))
    .sort();
  expect(files.length).toBeGreaterThan(300);
  expect(
    files.filter((name) =>
      LOOKBEHIND.test(readFileSync(join(SRC, name), "utf8")),
    ),
  ).toEqual([]);
});
