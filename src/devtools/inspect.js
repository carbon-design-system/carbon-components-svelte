// @ts-check
import { spacingTokens, typeTokens } from "../tokens/index.js";
import {
  backgroundOf,
  contrast,
  formatColor,
  nearestColor,
  parseColor,
  sameColor,
  traceColors,
} from "./color.js";
import {
  currentRules,
  declarations,
  longhandOf,
  oneLine,
  substitute,
} from "./css-rules.js";
import { hasOwnText, ownerOf, selectorOf, withParents } from "./element.js";
import {
  formatPx,
  nearestSpacing,
  nearestType,
  rootSize,
  typeScale,
} from "./scale.js";

/**
 * @typedef {import("./inspect.js").InspectedValue} Value
 * @typedef {import("./css-rules.js").RuleSet} RuleSet
 * @typedef {import("./color.js").ColorProperty} ColorProperty
 */

// WCAG asks nothing of the contrast of a disabled control.
const DISABLED = ":disabled, [aria-disabled='true'], [inert]";
const SIDES = /** @type {const} */ (["top", "right", "bottom", "left"]);
const LENGTH = /^(-?[\d.]+)(px|rem|em)?$/;
const INHERITED = /^(?:inherit|100%|1em)$/;
const MARK = /^9(\d{4})px$/;
const SPACING = Object.keys(spacingTokens);
const TYPE = Object.keys(typeTokens);
const TYPE_CLASS = /\.bx--type-([a-z]+(?:-[a-z]+)*-0\d)/;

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
function sideProperties(style, box, side) {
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
 */
function traceLength(rules, element, properties, px, indexOf, em) {
  const style = getComputedStyle(element);
  const found = declarations(
    rules,
    element,
    null,
    properties.flatMap((names) => names),
  );
  for (const { selector, property, text } of found) {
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
    };
  }
  return { rule: null, index: -1 };
}

/**
 * @param {RuleSet} rules
 * @param {Element} element
 * @param {string[][]} properties
 * @param {number} px
 * @returns {Value}
 */
function spacingValue(rules, element, properties, px) {
  const { rule, index } = traceLength(
    rules,
    element,
    properties,
    px,
    (name) => SPACING.indexOf(name.replace("--cds-", "")),
    Number.parseFloat(getComputedStyle(element).fontSize),
  );
  const nearest = nearestSpacing(px);
  return describe(
    formatPx(px),
    index === -1 ? null : SPACING[index],
    nearest,
    rule,
  );
}

/**
 * @param {string} value
 * @param {string | null} token
 * @param {{ token: string; value: string } | null} nearest
 * @param {string | null} rule
 * @returns {Value}
 */
function describe(value, token, nearest, rule) {
  return {
    value,
    token,
    source: token ? "token" : nearest?.value === value ? "value" : "none",
    nearest:
      token || !nearest ? null : { token: nearest.token, value: nearest.value },
    rule,
  };
}

/**
 * @param {RuleSet} rules
 * @param {Element} element
 * @returns {import("./inspect.js").InspectedType}
 */
function typeValue(rules, element) {
  const style = getComputedStyle(element);
  const size = Number.parseFloat(style.fontSize);
  const line = Number.parseFloat(style.lineHeight);
  const scale = typeScale();
  const near = nearestType(scale, size, line, style.fontWeight);
  /** @type {{ rule: string | null; index: number }} */
  let traced = { rule: null, index: -1 };
  for (const node of withParents(element)) {
    if (traced.rule) break;
    traced = traceLength(
      rules,
      node,
      [["font-size", "font"]],
      size,
      (name) => TYPE.findIndex((token) => name === `--cds-${token}-font-size`),
      Number.parseFloat(getComputedStyle(node.parentElement ?? node).fontSize),
    );
  }
  const used =
    TYPE[traced.index] ?? TYPE_CLASS.exec(traced.rule ?? "")?.[1] ?? null;
  // The size of one style with the line height of another is neither.
  const token =
    scale.find(
      (step) => step.token === used && Math.abs(step.line - line) < 0.5,
    )?.token ?? null;
  return {
    ...describe(
      `${formatPx(size)}/${Number.isNaN(line) ? "normal" : formatPx(line)}`,
      token,
      {
        token: near.token,
        value: `${formatPx(near.size)}/${formatPx(near.line)}`,
      },
      traced.rule,
    ),
    size,
    lineHeight: Number.isNaN(line) ? null : line,
    weight: Number(style.fontWeight),
  };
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
 * @returns {string | null}
 */
function colorRule(rules, element, pseudo, property) {
  const style = getComputedStyle(element, pseudo);
  const color = parseColor(style.getPropertyValue(property));
  const properties = colorProperties(style, property);
  const found = declarations(rules, element, pseudo, properties.flat());
  for (const { selector, property: name, text } of found) {
    const longhand = properties.find((names) => names.includes(name))?.[0];
    const value = longhandOf(
      longhand ?? name,
      name,
      substitute(text, (each) => style.getPropertyValue(each).trim()),
    ).toLowerCase();
    if (value === "inherit") break;
    const given = parseColor(value === "currentcolor" ? style.color : value);
    // Without a color to read, trust that the strongest rule won.
    if (!color || !given || sameColor(color, given)) return oneLine(selector);
  }
  const parent = element.parentElement;
  // A browser has colors of its own for some elements, such as a button.
  return property === "color" &&
    parent &&
    getComputedStyle(parent).color === style.color
    ? colorRule(rules, parent, null, property)
    : null;
}

/**
 * Whether something around the text makes it lighter than its color says.
 * @param {Element} element
 */
function isFaded(element) {
  for (const node of withParents(element)) {
    if (Number(getComputedStyle(node).opacity) < 1) return true;
  }
  return false;
}

/**
 * Whether the text is part of a disabled control, or its label.
 * @param {Element} element
 */
function isDisabled(element) {
  const label = element.closest("label");
  return (
    element.closest(DISABLED) !== null ||
    (label?.control?.matches(DISABLED) ?? false)
  );
}

/** @param {CSSStyleDeclaration} style */
function neededContrast(style) {
  const size = Number.parseFloat(style.fontSize);
  // WCAG counts text as large from 18pt, or from 14pt in bold.
  const large =
    size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
  return large ? 3 : 4.5;
}

/** @type {typeof import("./inspect.js").inspect} */
export function inspect(element) {
  const rules = currentRules();
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const hasText = hasOwnText(element);
  const behind = backgroundOf(element);

  const sides = (/** @type {"margin" | "padding"} */ box) =>
    /** @type {import("./inspect.js").InspectedSides} */ (
      Object.fromEntries(
        SIDES.map((side) => [
          side,
          spacingValue(
            rules,
            element,
            sideProperties(style, box, side),
            Number.parseFloat(style.getPropertyValue(`${box}-${side}`)) || 0,
          ),
        ]),
      )
    );
  const hasGap =
    style.display.includes("flex") || style.display.includes("grid");
  const gap = (/** @type {"row" | "column"} */ axis) =>
    spacingValue(
      rules,
      element,
      [[`${axis}-gap`, "gap"]],
      Number.parseFloat(style.getPropertyValue(`${axis}-gap`)) || 0,
    );

  const lines = SIDES.filter(
    (side) =>
      Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0,
  );
  /** @type {import("./color.js").ColorUse[]} */
  const uses = [
    { element, pseudo: null, property: "color" },
    {
      element: behind.element,
      pseudo: behind.pseudo,
      property: "background-color",
    },
    ...lines.map((side) => ({
      element,
      pseudo: null,
      property: /** @type {ColorProperty} */ (`border-${side}-color`),
    })),
  ];
  const traced = traceColors(uses);

  /**
   * @param {number} index
   * @param {"text" | "background" | "border"} role
   */
  function colorValue(index, role) {
    const { element: node, pseudo, property } = uses[index];
    const { token, follows } = traced[index];
    const color = parseColor(
      getComputedStyle(node, pseudo).getPropertyValue(property),
    );
    if (!color?.[3]) return null;
    return describe(
      formatColor(color),
      token,
      follows ? null : nearestColor(node, color, role),
      colorRule(rules, node, pseudo, property),
    );
  }

  const text = hasText && !isDisabled(element) ? parseColor(style.color) : null;
  const background = behind.image ? null : colorValue(1, "background");
  const needed = neededContrast(style);
  const ratio =
    text?.[3] && !behind.image && !isFaded(element)
      ? contrast(text, behind.color)
      : null;

  return {
    selector: selectorOf(element),
    owner: ownerOf(element),
    rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    margin: sides("margin"),
    padding: sides("padding"),
    gap: hasGap ? { row: gap("row"), column: gap("column") } : null,
    type: hasText ? typeValue(rules, element) : null,
    color: hasText ? colorValue(0, "text") : null,
    background: background && {
      ...background,
      from: `${selectorOf(behind.element)}${behind.pseudo ?? ""}`,
    },
    border: lines.length
      ? /** @type {import("./inspect.js").InspectedBorder} */ (
          Object.fromEntries(
            SIDES.map((side) => {
              const index = lines.indexOf(side);
              return [
                side,
                index === -1 ? null : colorValue(index + 2, "border"),
              ];
            }),
          )
        )
      : null,
    contrast:
      ratio === null
        ? null
        : {
            // Rounded down, so that 4.499 doesn't read as enough.
            ratio: Math.floor(ratio * 100) / 100,
            needed,
            passes: ratio >= needed,
          },
  };
}
