import devtoolsBarrel from "../../src/devtools/index.js?raw";
import barrel from "../../src/index.js?raw";
import vizBarrel from "../../src/viz/index.js?raw";
import { parseComponent } from "../utils/component-source";
import { sources } from "../utils/component-sources";

const BARREL_EXPORT = /default as (\w+) } from "\.\/(.+\.svelte)"/g;
const FORWARDS_REST_PROPS = /\$\$restProps|splitAriaNaming/;

/**
 * Exported components that render no element of their own, so a consumer
 * `class`, `style` or `data-*` has nowhere to go. Each says why.
 */
const exempt: Record<string, string> = {
  Breakpoint: "renderless; passes the current size to its slot",
  ChartColors: "renderless; pins the colors of the charts inside",
  LocalStorage: "renderless; syncs a value with localStorage",
  Motion: "renderless; sets the default transition for its children",
  NotificationIcon:
    "renders an icon component that its notification places and names",
  SchemaFields: "draws a `FormSection` for each group, and nothing around them",
  SessionStorage: "renderless; syncs a value with sessionStorage",
  Theme: "renderless; sets the theme on the document root",
  TooltipGroup: "renderless; shares the open delay across its tooltips",
};

const exported = new Map(
  Object.entries({
    "../../src/": barrel,
    "../../src/devtools/": devtoolsBarrel,
    "../../src/viz/": vizBarrel,
  }).flatMap(([dir, source]) =>
    [...source.matchAll(BARREL_EXPORT)].map(
      ([, name, path]): [string, string] => [name, `${dir}${path}`],
    ),
  ),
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
      expect([...parseComponent(source).elements]).toEqual([]);
    },
  );
});
