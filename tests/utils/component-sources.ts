import { parseComponent } from "./component-source";

/** The source of every component in `src/`, by its path from this folder. */
export const sources = import.meta.glob<string>("../../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** A component's file name: `Button` for `../../src/Button/Button.svelte`. */
export function componentName(path: string) {
  return path.replace(/^.*\/|\.svelte$/g, "");
}

/** Every component in `src/`, parsed, with its file name. */
export function parsedComponents() {
  return Object.entries(sources).map(([path, source]) => ({
    name: componentName(path),
    ...parseComponent(source),
  }));
}
