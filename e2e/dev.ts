/**
 * The fixture dev server, for local runs (playwright.config.ts): every
 * `e2e/fixtures/*.html` at its own path, bundled when first asked for and
 * again after an edit, with Svelte's development checks. The plugins come
 * from e2e/bunfig.toml, so run it with that config:
 *
 *   bun --config=e2e/bunfig.toml e2e/dev.ts --port 4173
 */
import path from "node:path";
import { parseArgs } from "node:util";
import type { HTMLBundle } from "bun";
import { fixturePages } from "./build.ts";

const { values } = parseArgs({
  options: { port: { type: "string", default: "4173" } },
});

const routes: Record<string, HTMLBundle> = {};
for (const page of fixturePages()) {
  routes[`/${path.basename(page)}`] = (await import(page)).default;
}
routes["/"] = routes["/index.html"];

const server = Bun.serve({
  port: Number(values.port),
  // No hot updates: a test that reloads the page gets the new code, and
  // an update can't land in the middle of one.
  development: { hmr: false, console: false },
  routes,
});

console.log(`Fixtures at ${server.url}`);
