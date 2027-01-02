// @glob-registry
import type { ComponentType, SvelteComponent } from "svelte";
import { biviumCases } from "../../e2e/helpers/bivium-cases";
import devtoolsBarrel from "../../src/devtools/index.js?raw";
import barrel from "../../src/index.js?raw";
import vizBarrel from "../../src/viz/index.js?raw";
import { NEEDS_PARENT } from "./needs-parent";

const BARREL_EXPORT = /default as (\w+) } from "\.\/(.+\.svelte)"/g;

const modules = import.meta.glob<ComponentType<SvelteComponent>>(
  "../../src/**/*.svelte",
  { import: "default" },
);
const sources = import.meta.glob<string>("../../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Every exported component that renders without a parent component. */
export const publicComponents = Object.entries({
  "../../src/": barrel,
  "../../src/devtools/": devtoolsBarrel,
  "../../src/viz/": vizBarrel,
})
  .flatMap(([dir, source]) =>
    [...source.matchAll(BARREL_EXPORT)].map(([, name, file]) => {
      const path = `${dir}${file}`;
      return {
        name,
        file: path.replace("../../", ""),
        source: sources[path] ?? "",
        load: modules[path],
      };
    }),
  )
  .filter(({ name }) => !NEEDS_PARENT.has(name));

/**
 * The components a sweep mounts: the ones bivium lists for `testFile`, which
 * names them in `@depends-on-each`, or all of them without a list.
 */
export function sweptComponents(testFile: string) {
  const cases = biviumCases(testFile);
  return publicComponents.filter(({ file }) => !cases || cases.has(file));
}
