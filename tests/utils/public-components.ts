import type { ComponentType, SvelteComponent } from "svelte";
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
