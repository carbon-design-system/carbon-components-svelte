// @depends-on-each src/**/*.svelte
// @glob-registry

// A prop changed after mount leaves the page as if the component had started
// with it. Each component is mounted twice per prop: once with the prop
// changed later, once with it from the start. Svelte 5 only: it is one sweep
// of the components' logic, and svelte-lint's `no-hidden-reactive-inputs`
// covers what the other versions track differently.
import { render } from "@testing-library/svelte";
import { type ComponentType, type SvelteComponent, tick } from "svelte";
import type { Expression } from "svelte-ast";
import { biviumCases } from "../e2e/helpers/bivium-cases";
import devtoolsBarrel from "../src/devtools/index.js?raw";
import barrel from "../src/index.js?raw";
import vizBarrel from "../src/viz/index.js?raw";
import { KEPT, SETUPS } from "./prop-changes.data";
import { parseComponent } from "./utils/component-source";
import { stubIntersectionObserver } from "./utils/intersection-observer-mock";
import { NEEDS_PARENT } from "./utils/needs-parent";

type Props = Record<string, unknown>;

const BARREL_EXPORT = /default as (\w+) } from "\.\/(.+\.svelte)"/g;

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
})
  .flatMap(([dir, source]) =>
    [...source.matchAll(BARREL_EXPORT)].map(([, name, file]) => ({
      name,
      path: `${dir}${file}`,
    })),
  )
  .filter(({ name }) => !NEEDS_PARENT.has(name));

const cases = biviumCases("tests/prop-changes.svelte5.test.ts");
const swept = components.filter(
  ({ path }) => !cases || cases.has(path.slice("../".length)),
);

/** A later value for a prop whose type or default doesn't tell one. */
const BY_NAME: Props = {
  locale: "de-DE",
  ratio: "4x3",
  timeZone: "Asia/Tokyo",
  width: "50%",
};

/** An icon, an element or an id: any other value would throw. */
const NOT_SWEPT = /^(getKey|id|open|ref|transition|.*(Ref|[iI]con))$/;

/** The JSDoc right above `export let name`. */
function docOf(source: string, name: string) {
  const before = source.slice(0, source.search(`export let ${name}\\b`));
  return before.trimEnd().endsWith("*/")
    ? before.slice(before.lastIndexOf("/**"))
    : "";
}

/** Another value than the default, or `undefined` if only `SETUPS` can say. */
function laterValue(name: string, doc: string, node: Expression | null) {
  // The component writes it, and a consumer only reads it.
  if (NOT_SWEPT.test(name) || doc.includes("@bindable readonly")) return;
  if (name in BY_NAME) return BY_NAME[name];
  const type = doc.match(/@type \{([\s\S]*)\}/)?.[1] ?? "";
  const initial = node?.type === "Literal" ? node.value : undefined;
  if (type.includes("=>")) {
    if (/=>\s*string/.test(type)) return () => "Changed";
    return /=>\s*boolean/.test(type) ? () => true : undefined;
  }
  if (typeof initial === "boolean") return !initial;
  if (type === "" || /^[\w\s"|-]+$/.test(type)) {
    const literal = [...type.matchAll(/"([^"]*)"/g)].find(
      ([, value]) => value !== initial,
    );
    if (literal) return literal[1];
    if (/\bboolean\b/.test(type)) return true;
    if (typeof initial === "number") return initial + 1;
    if (typeof initial === "string" || /\bstring\b/.test(type))
      return "Changed";
    if (/\bnumber\b/.test(type)) return 3;
  }
  return undefined;
}

const RANDOM_ID = /(ccs|panel-group)-[a-z0-9.]+/g;
const words = (text: string, separator: string | RegExp) =>
  text
    .split(separator)
    .map((word) => word.trim())
    .filter(Boolean)
    .sort()
    .join(" ");

/**
 * The tree as text, one node per line. Attributes, classes and styles are
 * sorted, since a later one is set after the others. What only a screen
 * reader hears is left out: it tells of the change.
 */
function outline(root: Node, indent = ""): string {
  let lines = "";
  for (const node of root.childNodes) {
    if (node instanceof Text) {
      const text = node.data.trim();
      if (text) lines += `${indent}${text}\n`;
    }
    if (
      !(node instanceof Element) ||
      node.matches(".bx--visually-hidden, [data-announcer]")
    )
      continue;
    const attributes = node.getAttributeNames().map((name) => {
      const value = node.getAttribute(name) ?? "";
      if (name === "value") return "";
      if (name === "class") return value && `class=${words(value, /\s+/)}`;
      if (name === "style") return value && `style=${words(value, ";")}`;
      return `${name}=${value}`;
    });
    if (node instanceof HTMLInputElement)
      attributes.push(`.value=${node.value} .checked=${node.checked}`);
    lines += `${indent}<${node.localName} ${words(attributes.join("\n"), "\n")}>\n`;
    lines += outline(node, `${indent} `);
  }
  return lines.replace(RANDOM_ID, "$1-#");
}

/** Some changes land in a frame, or after a short transition. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

describe("prop changes", () => {
  beforeAll(() => {
    stubIntersectionObserver();
  });

  it("knows each component it has data for", () => {
    const names = new Set(components.map(({ name }) => name));
    expect(
      [...Object.keys(SETUPS), ...Object.keys(KEPT)].filter(
        (name) => !names.has(name),
      ),
    ).toEqual([]);
  });

  it.each(swept)(
    "$name follows its props",
    async ({ name, path }) => {
      const load = modules[path];
      const source = sources[path];
      assert(source !== undefined);
      const component = await load();
      const { props } = parseComponent(source);
      const { props: given = {}, to = {} } = SETUPS[name] ?? {};
      const start: Props = {
        ...(props.has("id") && { id: "x" }),
        ...(props.has("open") && { open: true }),
        ...given,
      };

      async function show(
        wait: () => Promise<unknown>,
        initial: Props,
        change?: Props,
      ) {
        const { rerender, unmount } = render(component, { props: initial });
        await wait();
        // Not with nothing to change: it would set each prop a second time.
        if (change) await rerender(change);
        await wait();
        const shown = outline(document.body);
        unmount();
        document.body.replaceChildren();
        return shown;
      }

      const kept = KEPT[name] ?? {};
      for (const [prop, node] of props) {
        const value =
          prop in to ? to[prop] : laterValue(prop, docOf(source, prop), node);
        if (value === undefined) continue;
        const change = { [prop]: value };
        const compare = async (wait: () => Promise<unknown>) => ({
          later: await show(wait, start, change),
          fresh: await show(wait, { ...start, ...change }),
        });
        // The components share one page, so each waits for the last.
        // eslint-disable-next-line no-await-in-loop
        let shown = await compare(tick);
        // eslint-disable-next-line no-await-in-loop
        if (shown.later !== shown.fresh) shown = await compare(settle);

        const message = `${name}.${prop}`;
        if (prop in kept) expect(shown.later, message).not.toBe(shown.fresh);
        else expect(shown.later, message).toBe(shown.fresh);
      }
    },
    30_000,
  );
});
