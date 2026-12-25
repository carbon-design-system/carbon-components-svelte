/**
 * Names of the `--cds-viz-*` color tokens declared by `css/viz*.css`. Values
 * live in CSS only, so themes and consumer overrides keep working.
 */

export type VizSemanticColor =
  | "interactive"
  | "neutral"
  | "muted"
  | "success"
  | "error"
  | "warning"
  | "info";

export type VizSequentialHue = "purple" | "blue" | "cyan" | "teal";

export type VizDivergingPalette = "red-cyan" | "purple-teal";

/** A `--cds-viz-*` token name without the prefix, such as `"cat-03"`. */
export type VizColorToken =
  | `cat-${string}`
  | `distinct-${string}`
  | `group-${number}-${number}-${number}`
  | `seq-${VizSequentialHue}-${string}`
  | `div-${VizDivergingPalette}-${string}`;

/**
 * A series color: a semantic name, a 1-based categorical index, a viz token
 * name, or any CSS color value.
 */
export type VizColor =
  VizSemanticColor | VizColorToken | number | (string & {});

/**
 * The colors of a chart's series: `"distinct"`, or the 1-based option of
 * Carbon's prescribed groups.
 */
export type VizPalette = "distinct" | number;

export const VIZ_CATEGORICAL_COUNT: 14;

/** Semantic series colors, aliased to core theme tokens in CSS. */
export const VIZ_SEMANTIC_COLORS: readonly [
  "interactive",
  "neutral",
  "muted",
  "success",
  "error",
  "warning",
  "info",
];

/** Number of prescribed options for each group size. */
export const VIZ_GROUP_OPTIONS: {
  readonly 1: 4;
  readonly 2: 5;
  readonly 3: 5;
  readonly 4: 3;
  readonly 5: 2;
};

export const VIZ_SEQUENTIAL_STEPS: 11;
export const VIZ_DIVERGING_STEPS: 17;

/**
 * Resolve a `VizColor` to a CSS color value. Semantic names, categorical
 * indices (1-based, cycling past 14), and `--cds-viz-*` token names become
 * `var()` references. Anything else passes through as a CSS color.
 */
export function vizColor(
  color: VizColor | undefined | null,
): string | undefined;

/**
 * Colors for `count` series. `"distinct"`, the default, takes the first
 * `count` of the 14 colors in the order that keeps them apart for color-blind
 * people, so a series keeps its color when another is added. A number is the
 * 1-based option of Carbon's groups for up to 5 series, which
 * `@carbon/charts` uses; more take the categorical colors in order. Both
 * cycle past 14.
 */
export function categoricalColors(
  count: number,
  palette?: VizPalette,
): string[];

/**
 * The text color that holds 4.5:1 on a viz color. `undefined` for a color
 * of your own, whose contrast isn't known.
 */
export function onColor(color: VizColor | undefined | null): string | undefined;
