/**
 * Resolves `carbon-components-svelte` to this checkout, for `Bun.build` and
 * `Bun.plugin()`: the package itself and its subpaths to `src/`, and
 * `carbon-components-svelte/css/*` to `css/`. The e2e fixtures
 * (e2e/build.ts) and the hydration harness (tests/utils/hydrate-build.ts)
 * import the library by name, as an app does, and get the source under test.
 */
import path from "node:path";
import type { BunPlugin } from "bun";

const REPO = path.resolve(import.meta.dirname, "../..");
const NAME = "carbon-components-svelte";
const CARBON_SPECIFIER = /^carbon-components-svelte(\/|$)/;

/** The file `specifier` names in this checkout. */
export function resolveCarbon(specifier: string): string {
  const subpath = specifier.slice(NAME.length + 1);
  const target = subpath.startsWith("css/")
    ? path.join("css", subpath.slice("css/".length))
    : path.join("src", subpath);
  // A directory, such as `src/` for the package itself, resolves to its
  // index, as the subpath exports name it.
  return Bun.resolveSync(`./${target}`, REPO);
}

export const carbonAlias: BunPlugin = {
  name: "carbon-alias",
  setup(build) {
    build.onResolve({ filter: CARBON_SPECIFIER }, (args) => ({
      path: resolveCarbon(args.path),
    }));
  },
};
