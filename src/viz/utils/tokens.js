// @ts-check
// Names of the `--cds-viz-*` color tokens declared by `css/viz*.css`. Values
// live in CSS only, so themes and consumer overrides keep working.

/** @typedef {import("./tokens.d.ts").VizColor} VizColor */

export const VIZ_CATEGORICAL_COUNT = 14;

/** Semantic series colors, aliased to core theme tokens in CSS. */
export const VIZ_SEMANTIC_COLORS = /** @type {const} */ ([
  "interactive",
  "neutral",
  "muted",
  "success",
  "error",
  "warning",
  "info",
]);

/** Number of prescribed options for each group size. */
export const VIZ_GROUP_OPTIONS = /** @type {const} */ ({
  1: 4,
  2: 5,
  3: 5,
  4: 3,
  5: 2,
});

export const VIZ_SEQUENTIAL_STEPS = 11;
export const VIZ_DIVERGING_STEPS = 17;

const SEMANTIC = new Set(VIZ_SEMANTIC_COLORS);
const TOKEN_REGEX = /^(cat|distinct|group|seq|div)-[a-z0-9-]+$/;
const RAMP_REGEX = /^var\(--cds-viz-(seq|div)-[a-z-]+-(\d{2})\)$/;
const TOKEN_VAR = "var(--cds-viz-";

/**
 * @param {number} n
 * @returns {string}
 */
function pad(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Resolve a `VizColor` to a CSS color value. Semantic names, categorical
 * indices (1-based, cycling past 14), and `--cds-viz-*` token names become
 * `var()` references. Anything else passes through as a CSS color.
 *
 * @param {VizColor | undefined | null} color
 * @returns {string | undefined}
 */
export function vizColor(color) {
  if (color === undefined || color === null || color === "") return undefined;
  if (typeof color === "number") {
    if (!Number.isFinite(color)) return undefined;
    const index =
      (((Math.trunc(color) - 1) % VIZ_CATEGORICAL_COUNT) +
        VIZ_CATEGORICAL_COUNT) %
      VIZ_CATEGORICAL_COUNT;
    return `var(--cds-viz-cat-${pad(index + 1)})`;
  }
  if (SEMANTIC.has(/** @type {any} */ (color)) || TOKEN_REGEX.test(color)) {
    return `var(--cds-viz-${color})`;
  }
  return color;
}

/**
 * Colors for `count` series. `"distinct"` takes the first `count` of the 14
 * colors in the order that keeps them apart for color-blind people, so a
 * series keeps its color when another is added. A number is the 1-based
 * option of Carbon's groups for up to 5 series, which `@carbon/charts` uses;
 * more take the categorical colors in order. Both cycle past 14.
 *
 * @param {number} count
 * @param {import("./tokens.d.ts").VizPalette} [palette]
 * @returns {string[]}
 */
export function categoricalColors(count, palette = "distinct") {
  const size = Math.max(0, Math.trunc(count) || 0);
  // One series is the color of the micrographics beside it.
  if (size === 1 && (palette === "distinct" || palette === 1))
    return ["var(--cds-viz-interactive)"];
  /** @type {string[]} */
  const colors = [];

  if (palette === "distinct") {
    for (let i = 0; i < size; i++) {
      colors.push(
        `var(--cds-viz-distinct-${pad((i % VIZ_CATEGORICAL_COUNT) + 1)})`,
      );
    }
    return colors;
  }

  const options = VIZ_GROUP_OPTIONS[/** @type {1 | 2 | 3 | 4 | 5} */ (size)];
  if (options) {
    const o =
      ((((Math.trunc(palette) || 1) - 1) % options) + options) % options;
    for (let i = 1; i <= size; i++) {
      colors.push(`var(--cds-viz-group-${size}-${o + 1}-${i})`);
    }
    return colors;
  }

  for (let i = 1; i <= size; i++) {
    colors.push(/** @type {string} */ (vizColor(i)));
  }
  return colors;
}

/**
 * The text color that holds 4.5:1 on a viz color. `undefined` for a color
 * of your own, whose contrast isn't known.
 *
 * @param {VizColor | undefined | null} color
 * @returns {string | undefined}
 */
export function onColor(color) {
  const value = vizColor(color);
  if (!value?.startsWith(TOKEN_VAR)) return undefined;
  // The hues of a ramp share their lightness steps, so they share a token.
  if (RAMP_REGEX.test(value)) {
    return value.replace(RAMP_REGEX, "var(--cds-viz-on-$1-$2)");
  }
  return value.replace(TOKEN_VAR, `${TOKEN_VAR}on-`);
}
