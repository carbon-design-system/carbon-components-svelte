import barrel from "../../src/index.js?raw";
import {
  barrelComponents,
  type ComponentSource,
  parseComponent,
} from "../utils/component-source";
import { entries } from "./cases";

// Elements that take focus or carry a role, written out or implicit.
const FOCUSABLE = new Set([
  "a",
  "button",
  "details",
  "dialog",
  "fieldset",
  "input",
  "select",
  "summary",
  "textarea",
]);
const NO_ROLE = /^(presentation|none)/;
const RELATIVE_SVELTE = /^\.{1,2}\/.*\.svelte$/;

const sources = import.meta.glob<string>("../../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

const components = new Map(
  Object.entries(sources).map(([path, source]) => [
    path,
    parseComponent(source),
  ]),
);

const forwardsRestProps = ({ names }: ComponentSource) =>
  names.has("$$restProps") || names.has("splitAriaNaming");

/**
 * Renders a focusable element, a literal role, or sets `tabindex` or
 * `contenteditable`: as an attribute, or in code that builds the props an
 * element spreads, such as `{ tabindex: 0 }` or `$$props.tabindex`.
 */
const focusableOrRole = ({ elements, attributes, names }: ComponentSource) =>
  [...elements].some((name) => FOCUSABLE.has(name)) ||
  ["tabindex", "contenteditable"].some(
    (name) => attributes.has(name) || names.has(name),
  ) ||
  (attributes.get("role") ?? []).some(
    (role) => role !== null && !NO_ROLE.test(role),
  );

/** Resolve a relative `.svelte` import from one source path to another. */
const resolve = (from: string, spec: string) => {
  const parts = from.split("/").slice(0, -1);
  for (const segment of spec.split("/")) {
    if (segment === "..") parts.pop();
    else if (segment !== ".") parts.push(segment);
  }
  return parts.join("/");
};

/** The `.svelte` files a source imports by relative path. */
const svelteImports = (path: string, { defaultImports }: ComponentSource) =>
  [...defaultImports.values()]
    .filter((spec) => RELATIVE_SVELTE.test(spec))
    .map((spec) => resolve(path, spec));

/**
 * Sources that render something focusable or with a role, either in their
 * own markup or through a component they import, like a `Button` or `Link`.
 */
const interactive = new Set(
  [...components].filter(([, c]) => focusableOrRole(c)).map(([path]) => path),
);
for (let grew = true; grew;) {
  grew = false;
  for (const [path, component] of components) {
    if (interactive.has(path) || path.includes("Skeleton")) continue;
    if (svelteImports(path, component).some((file) => interactive.has(file))) {
      interactive.add(path);
      grew = true;
    }
  }
}

const exported = new Map(
  [...barrelComponents(barrel)].map(([name, file]) => [
    name,
    `../../src/${file}`,
  ]),
);

/**
 * Components that forward rest props and render something focusable or
 * with a role. Each one must either pass the contract or say why not, so a
 * new component can't skip the check by accident.
 */
const candidates = [...exported]
  .filter(([name, path]) => {
    const component = components.get(path);
    if (!component || name.endsWith("Skeleton")) return false;
    return forwardsRestProps(component) && interactive.has(path);
  })
  .map(([name]) => name)
  .sort();

describe("aria forwarding coverage", () => {
  const covered = new Set(entries.map((entry) => entry.name));

  it.each(candidates)("%s has a contract case or an exemption", (name) => {
    expect(covered.has(name)).toBe(true);
  });

  it("only lists exported components", () => {
    const unknown = [...covered].filter((name) => !exported.has(name));
    expect(unknown).toEqual([]);
  });
});
