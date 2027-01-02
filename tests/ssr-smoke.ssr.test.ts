// @vitest-environment node
// @depends-on-each src/**/*.svelte
// @glob-registry
import { JSDOM } from "jsdom";
import type { ComponentType, SvelteComponent } from "svelte";
import { render } from "svelte/server";
import { biviumCases } from "../e2e/helpers/bivium-cases";
import devtoolsBarrel from "../src/devtools/index.js?raw";
import barrel from "../src/index.js?raw";
import vizBarrel from "../src/viz/index.js?raw";
import { SETUPS } from "./prop-changes.data";
import { NEEDS_PARENT } from "./utils/needs-parent";
import { RANDOM_ID, renderSSR } from "./utils/ssr";

const BARREL_EXPORT = /default as (\w+) } from "\.\/(.+\.svelte)"/g;
const SWITCH = /export let (\w+) = (false|true);/g;
const OPEN_PROP = /export let open\b/;
const BAD_VALUE = /\bundefined\b|\[object Object\]|\bNaN\b/;

const modules = import.meta.glob<ComponentType<SvelteComponent>>(
  "../src/**/*.svelte",
  { import: "default" },
);
const sources = import.meta.glob<string>("../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

const components = Object.entries({
  "../src/": barrel,
  "../src/devtools/": devtoolsBarrel,
  "../src/viz/": vizBarrel,
}).flatMap(([dir, source]) =>
  [...source.matchAll(BARREL_EXPORT)].map(([, name, file]) => {
    const path = `${dir}${file}`;
    return { name, path, open: OPEN_PROP.test(sources[path] ?? "") };
  }),
);

const cases = biviumCases("tests/ssr-smoke.ssr.test.ts");
const swept = components.filter(
  ({ path }) => !cases || cases.has(path.slice("../".length)),
);

/** Attribute values and text that a missing or wrong prop renders. */
function findBadValues(document: Document) {
  const found: string[] = [];
  for (const element of document.body.querySelectorAll("*")) {
    for (const { name, value } of element.attributes) {
      if (BAD_VALUE.test(value)) {
        found.push(`<${element.localName} ${name}="${value}">`);
      }
    }
  }
  const text = document.body.textContent ?? "";
  if (BAD_VALUE.test(text)) found.push(`text "${text.trim()}"`);
  return found;
}

it("reads every component from the barrel", () => {
  expect(components.length).toBeGreaterThan(200);
  for (const { path } of components) expect(modules).toHaveProperty([path]);
});

it("flags undefined, [object Object], and NaN", () => {
  const { document } = new JSDOM(
    '<p title="undefined">NaN</p><span class="[object Object]"></span>',
  ).window;

  expect(findBadValues(document)).toEqual([
    '<p title="undefined">',
    '<span class="[object Object]">',
    'text "NaN"',
  ]);
});

describe.each(swept)("$name", ({ name, path, open }) => {
  const load = () => {
    const loadModule = modules[path];
    assert(loadModule);
    return loadModule();
  };

  if (NEEDS_PARENT.has(name)) {
    it("still needs a parent to render", async () => {
      const component = await load();

      expect(() => renderSSR(component)).toThrow();
    });
    return;
  }

  it("renders with default props", async () => {
    const { document } = renderSSR(await load());

    expect(findBadValues(document)).toEqual([]);
  });

  // Each switch on its own, with the data the component needs to draw much.
  it("renders with each switch turned", async () => {
    const component = await load();
    const props = SETUPS[name]?.props;
    const switches = (sources[path] ?? "").matchAll(SWITCH);
    const found = [...switches].flatMap(([, prop, value]) => {
      const turned = { ...props, [prop]: value === "false" };
      return findBadValues(renderSSR(component, turned).document).map(
        (bad) => `${prop}: ${bad}`,
      );
    });

    expect(found).toEqual([]);
  });

  if (open) {
    it("renders open", async () => {
      const { document } = renderSSR(await load(), { open: true });

      expect(findBadValues(document)).toEqual([]);
    });
  }

  // Raw output, so a random id is not normalized away.
  it.each(open ? [false, true] : [false])(
    "renders no random ids for an explicit id (open: %s)",
    async (isOpen) => {
      const component = await load();
      const props = {
        id: "fixed",
        open: isOpen || undefined,
      };
      const html = render(component, { props }).body;

      expect(html.match(RANDOM_ID)).toBeNull();
      expect(render(component, { props }).body).toBe(html);
    },
  );
});
