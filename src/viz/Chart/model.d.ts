/**
 * Pure data model for `Chart`: rows to series groups, extents to scales.
 */
import type { NumberFormat } from "../utils/format-compact.js";
import type { VizColor, VizPalette } from "../utils/tokens.js";

export type ChartSeriesKey = string | number;

export type ChartMargins = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type ChartSize = { width: number; height: number };

export type ChartGroup<T> = {
  key: ChartSeriesKey;
  /** The group's rows, in input order. */
  rows: T[];
  /** x per row: epoch ms, a number, or an index into the categories. */
  xs: number[];
  /** y per row. Non-finite for a missing value. */
  ys: number[];
  /** What identifies each row within the series: the `key` accessor's value, else its x as given, made unique. */
  keys: Array<string | number>;
  /** Resolved CSS color, usually a `var(--cds-viz-*)` reference. */
  color: string;
  hidden: boolean;
  /** Which y scale the series is plotted on. Defaults to the first. */
  axis?: "y" | "y2";
  /** Samples a log x axis has no place for, at zero or less, for the table. */
  below?: { xs: number[]; ys: number[] };
  /** Set when the series is a ghost of another, as a prior period is: it shares that series' color and hides with it. */
  ghost?: ChartSeriesKey;
};

export type ChartXKind = "time" | "linear" | "category";

export type BuiltGroups<T> = {
  groups: ChartGroup<T>[];
  kind: ChartXKind;
  categories: string[];
  /** The number or time each category stands for, when `band` made them. */
  bandValues?: number[];
  /** Whether `bandValues` are times. */
  bandTime?: boolean;
  /** Extent over visible series. `null` when there is nothing to plot. */
  xExtent: [number, number] | null;
  yExtent: [number, number] | null;
  /** The smallest value above zero, for a log axis. `Infinity` without one. */
  yPositive: number;
  /** Extent over the visible series on the secondary axis. */
  y2Extent: [number, number] | null;
};

/** A series as `groupRows` reads it: the data, before colors and flags. */
export type GroupedSeries<T> = {
  key: ChartSeriesKey;
  rows: T[];
  xs: number[];
  ys: number[];
  keys: Array<string | number>;
  /** Extent of this series alone, over every row. `null` when it has none. */
  xExtent: [number, number] | null;
  yExtent: [number, number] | null;
  /** The smallest value above zero, for a log axis. `Infinity` without one. */
  yPositive: number;
  /** Samples a log x axis has no place for, at zero or less, for the table. */
  below?: { xs: number[]; ys: number[] };
  ghost?: ChartSeriesKey;
};

export type GroupedRows<T> = {
  groups: GroupedSeries<T>[];
  kind: ChartXKind;
  categories: string[];
  /** The number or time each category stands for, when `band` made them. */
  bandValues?: number[];
  /** Whether `bandValues` are times. */
  bandTime?: boolean;
};

export type GroupRowsOptions<T> = {
  x: (row: T, index: number) => number | Date | string;
  y: (row: T, index: number) => number | null | undefined;
  series: (row: T, index: number) => ChartSeriesKey;
  /** What identifies a row within its series. Defaults to the x as given. */
  key?: (row: T, index: number) => string | number;
  /** Series that are ghosts of another, keyed by their own key: `{ "EMEA (prior)": "EMEA" }`. */
  ghosts?: Record<string, ChartSeriesKey>;
  /**
   * Give every distinct x its own slot, as bars need. A numeric or time x
   * becomes categories in ascending order.
   */
  band?: boolean;
  /** `"log"` leaves a numeric x of zero or less out of the plot. @default "linear" */
  xScale?: "linear" | "log";
  /** Used to label time and number categories in band mode. */
  locale?: string;
};

export type DecorateGroupsOptions = {
  /** Every other series turns gray. */
  highlight?: ReadonlyArray<string | number>;
  hidden?: ReadonlyArray<ChartSeriesKey>;
  /** Series plotted on a secondary y axis, with its own domain. */
  secondary?: ReadonlyArray<ChartSeriesKey>;
  /** Fixed color per series key. */
  colors?: Record<string, VizColor>;
  /** `"distinct"`, or the 1-based option of Carbon's prescribed groups. */
  palette?: VizPalette;
};

export type BuildGroupsOptions<T> = GroupRowsOptions<T> & DecorateGroupsOptions;

export type ChartDomain = {
  x: [number, number];
  y: [number, number];
  /** Domain of the secondary y axis, or `null` without one. */
  y2: [number, number] | null;
  /** `"log"` only when it was asked for and a numeric x is above zero. */
  xScale?: "linear" | "log";
  /** `"log"` only when it was asked for and a value is above zero. */
  yScale?: "linear" | "log";
  kind: ChartXKind;
  categories: string[];
  /** The number or time each category stands for, when `band` made them. */
  bandValues?: number[];
  /** Whether `bandValues` are times. */
  bandTime?: boolean;
};

export type ResolveDomainOptions = {
  /**
   * Fixed bounds, or `"nice"` to round a numeric x out to tick values. On a
   * category axis, bounds are category indexes, as a zoom sets them.
   */
  xDomain?: readonly [number | Date, number | Date] | "nice";
  /**
   * Fixed bounds, `"auto"` for the data's extent, `"nice"` to round it out,
   * or `"marks"` to measure only what marks register, as a waterfall wants.
   */
  yDomain?: readonly [number, number] | "auto" | "nice" | "marks";
  y2Domain?: readonly [number, number] | "auto" | "nice";
  /** @default "linear" */
  xScale?: "linear" | "log";
  /** @default "linear" */
  yScale?: "linear" | "log";
  /** Include zero in the y domains. @default true */
  zero?: boolean;
  /** How many ticks a nice y domain is rounded for. @default 5 */
  yTicks?: number;
  /** Extra y values marks asked to keep in view. */
  include?: ReadonlyArray<number>;
  /** The same for the secondary axis, while a series is on it. */
  includeY2?: ReadonlyArray<number>;
};

export type BuildScalesOptions = {
  locale?: string;
  margin?: Partial<ChartMargins>;
  /** Extra space marks asked for, added to the default margins. */
  reserved?: ReadonlyArray<{
    side: keyof ChartMargins;
    px: number;
    shared?: string;
  }>;
  yFormat?: NumberFormat;
  /** The axis is in percent, and `yFormat` writes the values only. */
  shares?: boolean;
  /** Gets the x value: a number, a time in milliseconds, or the category. */
  xFormat?: (value: any) => string;
  xLabelFormat?: (value: any) => string;
  y2Format?: NumberFormat;
  y2Domain?: readonly [number, number] | "auto" | "nice";
  /** @default "vertical" */
  orientation?: "vertical" | "horizontal";
};

export type ChartValueScale = {
  map(value: number): number;
  invert(px: number): number;
  /** Where a bar or an area starts, in pixels: at zero, kept in the plot. */
  start: number;
};

export type ChartScales = {
  x: { map(value: number | Date): number; invert(px: number): number };
  /** How `x` places numbers. Times and categories are on a linear scale. */
  xScale?: "linear" | "log";
  /** A log axis maps a value that is not above zero to `NaN`. */
  y: ChartValueScale;
  xTicks: number[];
  yTicks: number[];
  /** Tick label formatters. */
  xFormat(value: number): string;
  yFormat(value: number): string;
  /** Full-precision x label, for tooltips and announcements. */
  xLabel(value: number): string;
  /**
   * Value formatters for tooltips, the table, and announcements: every
   * digit by default, the tick format when `yFormat` or `y2Format` is given.
   */
  yValue(value: number): string;
  y2Value(value: number): string;
  /** A change from another value, as a signed percent. `0.1` is `+10.0%`. */
  changeValue(ratio: number): string;
  /**
   * Width of one category slot. `x.map(index)` is the slot's center.
   * `undefined` on a time or linear axis.
   */
  step: number | undefined;
  /** How the x values in each group should be read. */
  kind: ChartXKind;
  /** Labels for a categorical x, indexed by a group's `xs`. */
  categories: ReadonlyArray<string>;
  /** The number or time each category stands for, when bars made them. */
  bandValues?: ReadonlyArray<number>;
  /** The secondary y scale, or `null` when no series is plotted on one. */
  y2: ChartValueScale | null;
  /** Secondary tick values, at the same positions as `yTicks`. */
  y2Ticks: number[];
  y2Format(value: number): string;
  /**
   * Whether the x scale maps onto vertical pixels and the y scale onto
   * horizontal ones, as for horizontal bars.
   */
  horizontal: boolean;
  margin: ChartMargins;
  plot: { x0: number; x1: number; y0: number; y1: number };
};

/** Average glyph width of 12px IBM Plex Sans. */
export const GLYPH_WIDTH: number;

/**
 * Group rows into series and measure their extents. A string `x` makes the
 * axis categorical: `xs` then holds indexes into `categories`.
 */
export function groupRows<T>(
  rows: ReadonlyArray<T>,
  options: GroupRowsOptions<T>,
): GroupedRows<T>;

export function decorateGroups<T>(
  grouped: GroupedRows<T>,
  options: DecorateGroupsOptions,
): BuiltGroups<T>;

export function buildGroups<T>(
  rows: ReadonlyArray<T>,
  options: BuildGroupsOptions<T>,
): BuiltGroups<T>;

/** Resolve the domain to plot from measured extents and the chart's options. */
export function resolveDomain(
  built: BuiltGroups<unknown>,
  options: ResolveDomainOptions,
): ChartDomain;

/** Whether any data lies outside a domain, so a mark can leave the plot. */
export function leavesDomain(
  built: BuiltGroups<unknown>,
  domain: ChartDomain,
  options?: {
    include?: ReadonlyArray<number>;
    includeY2?: ReadonlyArray<number>;
  },
): boolean;

/** Whether two domains plot identically. */
export function sameDomain(a: ChartDomain | null, b: ChartDomain): boolean;

/**
 * Scales, ticks, formatters, and the plot box for a domain at a size. The
 * left margin is estimated from the formatted y tick labels.
 */
export function buildScales(
  domain: ChartDomain,
  size: ChartSize,
  options?: BuildScalesOptions,
): ChartScales;

/**
 * Which tick labels to show so neighbors do not collide. Label width is
 * estimated from its text, so nothing is measured. Keeps every `n`th label,
 * always including the first.
 */
export function thinLabels(
  positions: ReadonlyArray<number>,
  labels: ReadonlyArray<string>,
  gap?: number,
): boolean[];

/** The caller's row at `index`. A ghost series wraps each one, to shift its x. */
export function datumAt<T>(group: ChartGroup<T>, index: number): T;

/**
 * The y scale a group is plotted on: the secondary one for a series the
 * chart was told to put there, when it has one.
 */
export function yScaleOf(
  scales: ChartScales,
  group: { axis?: "y" | "y2" },
): ChartScales["y"];

/** Where the low end of a range is drawn, also on a log axis. */
export function lowEndOf(scale: ChartScales["y"], value: number): number;

/** The groups a mark draws: all of them, or only the series it was given. */
export function pickGroups<G extends { key: ChartSeriesKey }>(
  groups: ReadonlyArray<G>,
  keys: ReadonlyArray<ChartSeriesKey> | undefined,
): ReadonlyArray<G>;

export function withoutPrior<G extends { ghost?: ChartSeriesKey }>(
  groups: ReadonlyArray<G>,
): ReadonlyArray<G>;

export function besidePrior<
  G extends { key: ChartSeriesKey; ghost?: ChartSeriesKey },
>(groups: ReadonlyArray<G>): ReadonlyArray<G>;

/** A point the tooltip lists: the hovered x's value in one series. */
export type TooltipPoint<T = any> = {
  series: ChartSeriesKey;
  datum: T;
  index: number;
  y: number;
  color: string;
  axis?: "y" | "y2";
  /** The value in its axis's format. */
  value: string;
};

/**
 * The order of the tooltip's rows: as the series are, the stack's top first,
 * by value, or a comparison of two points.
 */
export type TooltipSort<T = any> =
  | "series"
  | "stack"
  | "value"
  | "value-asc"
  | ((a: TooltipPoint<T>, b: TooltipPoint<T>) => number);

/** Options a preset's `tooltip` prop forwards to `ChartTooltip`. */
export type TooltipOptions<T = any> = {
  /** Milliseconds a pointer rests before the tooltip shows. Default 150. */
  delay?: number;
  /** The order of the rows. Default `"series"`, or `"stack"` on a stacked preset. A comparator sees each point's `datum` as the row type. */
  sort?: TooltipSort<T>;
  /** Rows shown before the rest fold into one "+N more" line. */
  maxRows?: number;
  /** The text of that line. */
  moreLabel?: (count: number) => string;
};
