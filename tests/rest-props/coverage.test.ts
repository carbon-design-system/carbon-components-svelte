import { parse, walk } from "svelte-ast";
import barrel from "../../src/index.js?raw";

const BARREL_EXPORT = /default as (\w+) } from "\.\/(.+\.svelte)"/g;
// The same signature `tests/aria-forwarding/coverage.test.ts` reads: a
// `$$restProps` or `$$props` spread, or a split of them.
const FORWARDS_REST_PROPS = /\$\$restProps|\$\$props|splitAriaNaming/;

/** The HTML and SVG elements the markup renders. */
const elements = (source: string) => {
  const names: string[] = [];
  walk(parse(source, { css: false, comments: false }), {
    enter: (node) => node.type === "RegularElement" && names.push(node.name),
  });
  return names;
};

const sources = import.meta.glob<string>("../../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

/**
 * Exported components that render no element of their own, so a consumer
 * `class`, `style` or `data-*` has nowhere to go. Each says why.
 */
const exempt: Record<string, string> = {
  Breakpoint: "renderless; passes the current size to its slot",
  LocalStorage: "renderless; syncs a value with localStorage",
  NotificationIcon:
    "renders an icon component that its notification places and names",
  SessionStorage: "renderless; syncs a value with sessionStorage",
  Theme: "renderless; sets the theme on the document root",
  TooltipGroup: "renderless; shares the open delay across its tooltips",
};

const exported = new Map(
  [...barrel.matchAll(BARREL_EXPORT)].map(([, name, path]) => [
    name,
    `../../src/${path}`,
  ]),
);

const components = [...exported]
  .filter(([, path]) => sources[path])
  .map(([name, path]) => [name, sources[path]] as const)
  .sort(([a], [b]) => a.localeCompare(b));

describe("rest props coverage", () => {
  it("reads the exported components", () => {
    expect(components.length).toBeGreaterThan(300);
  });

  it.each(components.filter(([name]) => !(name in exempt)))(
    "%s forwards rest props",
    (_, source) => {
      expect(source).toMatch(FORWARDS_REST_PROPS);
    },
  );

  it.each(Object.keys(exempt))(
    "%s is exempt and renders no element",
    (name) => {
      const path = exported.get(name);
      expect(path).toBeDefined();
      const source = sources[path as string];
      expect(source).not.toMatch(FORWARDS_REST_PROPS);
      expect(elements(source)).toEqual([]);
    },
  );
});
