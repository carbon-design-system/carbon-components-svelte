// @vitest-environment node
import type { ComponentType, SvelteComponent } from "svelte";
import barrel from "../../src/index.js?raw";
import { barrelComponents, parseComponent } from "../utils/component-source";
import { RANDOM_ID, renderRaw } from "../utils/ssr";
import Families from "./Families.test.svelte";
import Scoped from "./Scoped.test.svelte";
import { FAMILIES } from "./families";

/** Attributes that carry an id or point at one. */
const ID_ATTRIBUTE = /\s(id|for|name|form|list|aria-[a-z]+)="([^"]*)"/g;

const idAttributes = (html: string) =>
  [...html.matchAll(ID_ATTRIBUTE)].map(([, name, value]) => `${name}=${value}`);

describe("an explicit id on the root", () => {
  it.each(FAMILIES)(
    "%s renders no random id and the same ids twice",
    (family) => {
      const html = renderRaw(Families, { family });

      expect(html.match(RANDOM_ID)).toBeNull();
      expect(idAttributes(html).length).toBeGreaterThan(0);
      expect(renderRaw(Families, { family })).toBe(html);
    },
  );
});

const modules = import.meta.glob<ComponentType<SvelteComponent>>(
  "../../src/**/*.svelte",
  { import: "default" },
);
const sources = import.meta.glob<string>("../../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

const components = [...barrelComponents(barrel)].map(([name, file]) => {
  const source = sources[`../../src/${file}`];
  return {
    name,
    path: `../../src/${file}`,
    open: source !== undefined && parseComponent(source).props.has("open"),
  };
});

describe("a root scope around a component with no id", () => {
  it.each(components)(
    "$name renders no random id and the same ids twice",
    async ({ path, open }) => {
      const loadModule = modules[path];
      assert(loadModule);
      const component = await loadModule();

      for (const props of open ? [{}, { open: true }] : [{}]) {
        let html: string;
        try {
          html = renderRaw(Scoped, { component, props });
        } catch {
          // A child that needs its parent throws without one, in a scope or not
          // (`NEEDS_PARENT` in ssr-smoke.ssr.test.ts).
          return;
        }

        expect(html.match(RANDOM_ID)).toBeNull();
        expect(idAttributes(renderRaw(Scoped, { component, props }))).toEqual(
          idAttributes(html),
        );
      }
    },
  );
});
