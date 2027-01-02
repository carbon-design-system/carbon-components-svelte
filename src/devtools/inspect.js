// @ts-check
import { spacingTokens, typeTokens } from "../tokens/index.js";
import {
  backgroundOf,
  contrast,
  formatColor,
  nearestColor,
  parseColor,
  traceColors,
} from "./color.js";
import { currentRules } from "./css-rules.js";
import { hasOwnText, ownerOf, selectorOf } from "./element.js";
import { formatPx, nearestSpacing, nearestType, typeScale } from "./scale.js";
import {
  colorRule,
  isDisabled,
  isFaded,
  neededContrast,
  sideProperties,
  SIDES,
  traceLength,
  traceType,
} from "./trace.js";

/**
 * @typedef {import("./inspect.js").InspectedValue} Value
 * @typedef {import("./css-rules.js").RuleSet} RuleSet
 * @typedef {import("./color.js").ColorProperty} ColorProperty
 */

const SPACING = Object.keys(spacingTokens);
const TYPE = Object.keys(typeTokens);
const TYPE_CLASS = /\.bx--type-([a-z]+(?:-[a-z]+)*-0\d)/;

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
  const { rule, index } = traceType(rules, element, (name) =>
    TYPE.findIndex((token) => name === `--cds-${token}-font-size`),
  );
  const used = TYPE[index] ?? TYPE_CLASS.exec(rule ?? "")?.[1] ?? null;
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
      rule,
    ),
    size,
    lineHeight: Number.isNaN(line) ? null : line,
    weight: Number(style.fontWeight),
  };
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
      colorRule(rules, node, pseudo, property)?.rule ?? null,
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
