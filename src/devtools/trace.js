// @ts-check
import { parseColor, sameColor } from "./color.js";
import { declarations, longhandOf, oneLine, substitute } from "./css-rules.js";
import { withParents } from "./element.js";
import { rootSize } from "./scale.js";

/**
 * @typedef {import("./css-rules.js").RuleSet} RuleSet
 * @typedef {import("./color.js").ColorProperty} ColorProperty
 * @typedef {{ rule: string | null; index: number; property: string; text: string; alone: boolean; owner: Owner }} TracedLength
 * @typedef {{ rule: string; owner: Owner }} TracedRule
 * @typedef {import("./css-rules.js").Owner} Owner
 */

// WCAG asks nothing of the contrast of a disabled control.
const DISABLED =
  ":disabled, [aria-disabled='true'], [inert], [class*='--disabled']";
export const SIDES = /** @type {const} */ (["top", "right", "bottom", "left"]);
/** @type {TracedLength} */
const NOT_FOUND = {
  rule: null,
  index: -1,
  property: "",
  text: "",
  alone: false,
  owner: null,
};
const LENGTH = /^(-?[\d.]+)(px|rem|em)?$/;
const INHERITED = /^(?:inherit|100%|1em)$/;
const MARK = /^9(\d{4})px$/;

/**
 * The logical name of a side, such as `inline-start` for the left.
 * @param {CSSStyleDeclaration} style
 * @param {(typeof SIDES)[number]} side
 */
function logicalSide(style, side) {
  if (style.writingMode !== "horizontal-tb") return null;
  if (side === "top") return "block-start";
  if (side === "bottom") return "block-end";
  return (side === "left") === (style.direction === "ltr")
    ? "inline-start"
    : "inline-end";
}

/**
 * The longhands that set one side, each with its shorthands.
 * @param {CSSStyleDeclaration} style
 * @param {"margin" | "padding"} box
 * @param {(typeof SIDES)[number]} side
 */
export function sideProperties(style, box, side) {
  const names = [[`${box}-${side}`, box]];
  const logical = logicalSide(style, side);
  if (logical) {
    names.push([`${box}-${logical}`, `${box}-${logical.split("-")[0]}`]);
  }
  return names;
}

/**
 * The declarations of a custom property, on the element or around it.
 * @param {RuleSet} rules
 * @param {Element} element
 * @param {string} name
 */
function customProperty(rules, element, name) {
  for (const node of withParents(element)) {
    const [first] = declarations(rules, node, null, [name]);
    if (first) return first.text;
  }
  return null;
}

/**
 * Put a mark in the place of each token of `names`, also behind the app's
 * own variables, and the value in the place of every other variable.
 * @param {RuleSet} rules
 * @param {Element} element
 * @param {string} text
 * @param {(name: string) => number} indexOf
 * @param {number} [depth]
 * @returns {string}
 */
function mark(rules, element, text, indexOf, depth = 0) {
  return substitute(text, (name) => {
    const index = indexOf(name);
    if (index !== -1) return `9${String(index).padStart(4, "0")}px`;
    const own = depth < 5 ? customProperty(rules, element, name) : null;
    return own && mark(rules, element, own, indexOf, depth + 1);
  });
}

/**
 * @param {string} text
 * @param {number} em
 * @returns {number | null} pixels, or `null` for a length that only the layout knows
 */
function toPx(text, em) {
  const match = LENGTH.exec(text);
  if (!match) return null;
  const unit = { px: 1, rem: rootSize(), em }[match[2] ?? "px"] ?? 1;
  return Number(match[1]) * unit;
}

/**
 * The rule that gives a length, and the token it uses.
 * @param {RuleSet} rules
 * @param {Element} element
 * @param {string[][]} properties
 * @param {number} px the computed value
 * @param {(name: string) => number} indexOf
 * @param {number} em
 * @returns {TracedLength}
 */
export function traceLength(rules, element, properties, px, indexOf, em) {
  const style = getComputedStyle(element);
  const found = declarations(
    rules,
    element,
    null,
    properties.flatMap((names) => names),
  );
  for (const { selector, property, text, owner } of found) {
    const longhand =
      properties.find((names) => names.includes(property))?.[0] ?? property;
    const value = longhandOf(
      longhand,
      property,
      substitute(text, (name) => style.getPropertyValue(name).trim()),
    );
    // It takes the value of the element around it.
    if (INHERITED.test(value)) break;
    const size = toPx(value, em);
    // A rule that doesn't give the computed value didn't win, such as one in
    // a container query.
    if (size !== null && Math.abs(size - px) > 0.5) continue;
    const marked = MARK.exec(
      longhandOf(longhand, property, mark(rules, element, text, indexOf)),
    );
    return {
      rule: oneLine(selector),
      index: marked ? Number(marked[1]) : -1,
      property,
      text: value,
      alone: substitute(text, () => "1px").split(" ").length === 1,
      owner,
    };
  }
  return NOT_FOUND;
}

/**
 * The rule that gives the size of a text, on the element or around it, and
 * the element it is on.
 * @param {RuleSet} rules
 * @param {Element} element
 * @param {(name: string) => number} indexOf
 * @returns {TracedLength & { node: Element | null }}
 */
export function traceType(rules, element, indexOf) {
  const size = Number.parseFloat(getComputedStyle(element).fontSize);
  for (const node of withParents(element)) {
    const around = getComputedStyle(node.parentElement ?? node).fontSize;
    const traced = traceLength(
      rules,
      node,
      [["font-size", "font"]],
      size,
      indexOf,
      Number.parseFloat(around),
    );
    if (traced.rule) return { ...traced, node };
  }
  return { ...NOT_FOUND, node: null };
}

/**
 * The longhands that set a color, each with its shorthands.
 * @param {CSSStyleDeclaration} style
 * @param {ColorProperty} property
 */
function colorProperties(style, property) {
  if (property === "color") return [["color"]];
  if (property === "background-color") {
    return [["background-color", "background"]];
  }
  const side = /** @type {(typeof SIDES)[number]} */ (property.split("-")[1]);
  const names = [[property, `border-${side}`, "border-color", "border"]];
  const logical = logicalSide(style, side);
  if (logical) {
    const axis = logical.split("-")[0];
    names.push([
      `border-${logical}-color`,
      `border-${logical}`,
      `border-${axis}-color`,
      `border-${axis}`,
    ]);
  }
  return names;
}

/**
 * The rule that gives a color: on the element, or around it for a color that
 * is inherited.
 * @param {RuleSet} rules
 * @param {Element} element
 * @param {string | null} pseudo
 * @param {ColorProperty} property
 * @param {boolean} [inherited] whether to look around the element too
 * @returns {TracedRule | null}
 */
export function colorRule(rules, element, pseudo, property, inherited = true) {
  const style = getComputedStyle(element, pseudo);
  const color = parseColor(style.getPropertyValue(property));
  const properties = colorProperties(style, property);
  const found = declarations(rules, element, pseudo, properties.flat());
  for (const { selector, property: name, text, owner } of found) {
    const longhand = properties.find((names) => names.includes(name))?.[0];
    const value = longhandOf(
      longhand ?? name,
      name,
      substitute(text, (each) => style.getPropertyValue(each).trim()),
    ).toLowerCase();
    if (value === "inherit") break;
    const given = parseColor(value === "currentcolor" ? style.color : value);
    // Without a color to read, trust that the strongest rule won.
    if (!color || !given || sameColor(color, given)) {
      return { rule: oneLine(selector), owner };
    }
  }
  const parent = element.parentElement;
  // A browser has colors of its own for some elements, such as a button.
  return inherited &&
    property === "color" &&
    parent &&
    getComputedStyle(parent).color === style.color
    ? colorRule(rules, parent, null, property)
    : null;
}

/**
 * Whether something around the text makes it lighter than its color says.
 * @param {Element} element
 */
export function isFaded(element) {
  for (const node of withParents(element)) {
    if (Number(getComputedStyle(node).opacity) < 1) return true;
  }
  return false;
}

/**
 * Whether the text is part of a disabled control, or its label.
 * @param {Element} element
 */
export function isDisabled(element) {
  const label = element.closest("label");
  return (
    element.closest(DISABLED) !== null ||
    (label?.control?.matches(DISABLED) ?? false)
  );
}

/** @param {CSSStyleDeclaration} style */
export function neededContrast(style) {
  const size = Number.parseFloat(style.fontSize);
  // WCAG counts text as large from 18pt, or from 14pt in bold.
  const large =
    size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
  return large ? 3 : 4.5;
}
