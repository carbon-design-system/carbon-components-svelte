// @ts-check

const FIELD =
  "textarea, select, input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=color], [type=image], [type=hidden])";
const GENERATED_ID = /(?:^|-)ccs-[a-z0-9]{6,}/;

/**
 * An element and each element around it, from the inside out.
 * @param {Element} element
 */
export function withParents(element) {
  const nodes = [element];
  for (let up = element.parentElement; up; up = up.parentElement)
    nodes.push(up);
  return nodes;
}

/**
 * Whether an element has text of its own, as a text field does.
 * @param {Element} element
 */
export function hasOwnText(element) {
  if (element.matches(FIELD)) return true;
  return [...element.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim(),
  );
}

/**
 * Who styles an element: Carbon, if it has a `bx--` class, or the app, if it
 * has another class or a style. One with neither belongs to the closest
 * element around it that has.
 * @param {Element} element
 * @param {Map<Element, "app" | "carbon">} [cache]
 * @returns {"app" | "carbon"}
 */
export function ownerOf(element, cache = new Map()) {
  const hit = cache.get(element);
  if (hit) return hit;
  const classes = [...element.classList];
  /** @type {"app" | "carbon"} */
  let owner = "app";
  if (classes.some((name) => name.startsWith("bx--"))) owner = "carbon";
  else if (
    !classes.length &&
    !element.hasAttribute("style") &&
    element.parentElement &&
    element !== document.body
  ) {
    owner = ownerOf(element.parentElement, cache);
  }
  cache.set(element, owner);
  return owner;
}

/** @param {Element} element */
function step(element) {
  const tag = element.localName;
  const name = [...element.classList].find(
    (each) => !each.startsWith("svelte-"),
  );
  const own = name ? `${CSS.escape(tag)}.${CSS.escape(name)}` : CSS.escape(tag);
  const twins = [...(element.parentElement?.children ?? [])].filter((each) =>
    each.matches(own),
  );
  if (twins.length < 2) return own;
  const sameTag = [...(element.parentElement?.children ?? [])].filter(
    (each) => each.localName === tag,
  );
  return `${own}:nth-of-type(${sameTag.indexOf(element) + 1})`;
}

/**
 * The shortest path of ids, classes and tags that finds only this element.
 * @param {Element} element
 */
export function selectorOf(element) {
  /** @type {string[]} */
  const steps = [];
  for (const node of withParents(element)) {
    const fixed = node.id && !GENERATED_ID.test(node.id);
    steps.unshift(fixed ? `#${CSS.escape(node.id)}` : step(node));
    const path = steps.join(" > ");
    if (document.querySelectorAll(path).length === 1) return path;
  }
  return steps.join(" > ");
}
