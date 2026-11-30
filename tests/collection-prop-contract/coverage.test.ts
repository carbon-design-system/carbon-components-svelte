import { type BinaryExpression, walk } from "svelte-ast";
import { parseComponent } from "../utils/component-source";
import { cases, exempt, NO_REFERENCE_CHECK } from "./cases";
import { key } from "./contract";

const sources = import.meta.glob<string>("../../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

const name = (path: string) => path.replace(/^.*\/|\.svelte$/g, "");

const components = Object.entries(sources).map(([path, source]) => ({
  name: name(path),
  ...parseComponent(source),
}));

/** Every `Component.prop` whose prop defaults to an empty array. */
const candidates = components
  .flatMap(({ name, props }) =>
    [...props]
      .filter(
        ([, value]) =>
          value?.type === "ArrayExpression" && value.elements.length === 0,
      )
      .map(([prop]) => `${name}.${prop}`),
  )
  .sort();

const covered = new Set(cases.map(key));

it.each(candidates)("%s has a case or an exemption", (candidate) => {
  expect(covered.has(candidate) || candidate in exempt).toBe(true);
});

it("only exempts props that need it", () => {
  const stale = Object.keys(exempt).filter(
    (candidate) => !candidates.includes(candidate) || covered.has(candidate),
  );
  expect(stale).toEqual([]);
});

const isNamed = (node: BinaryExpression["left"], name: string) =>
  node.type === "Identifier" && node.name === name;

/**
 * A `prev`, `stable`, or `cached` copy of the prop, or the prop compared by
 * reference to another variable. `!== undefined` and `!== null` don't count.
 */
const hasReferenceCheck = (component: string, prop: string) => {
  const found = components.find((c) => c.name === component);
  if (!found) return false;
  const Prop = prop[0].toUpperCase() + prop.slice(1);
  if (["prev", "stable", "cached"].some((p) => found.names.has(p + Prop))) {
    return true;
  }
  let compared = false;
  walk(found.ast, {
    enter(node) {
      if (
        node.type === "BinaryExpression" &&
        (node.operator === "===" || node.operator === "!==") &&
        ((isNamed(node.left, prop) &&
          node.right.type !== "Literal" &&
          !isNamed(node.right, "undefined")) ||
          isNamed(node.right, prop))
      ) {
        compared = true;
      }
    },
  });
  return compared;
};

const unchecked = Object.keys(exempt).filter(
  (candidate) => exempt[candidate] === NO_REFERENCE_CHECK,
);

it.each(unchecked)("%s still has no reference check", (candidate) => {
  const [component, prop] = candidate.split(".");
  expect(hasReferenceCheck(component, prop)).toBe(false);
});
