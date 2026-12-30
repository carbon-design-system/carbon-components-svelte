import type { ChartGroup, ChartScales, ChartSeriesKey } from "./model.js";

export type WaterfallOptions = {
  /** Categories drawn as subtotals, from zero to the running total. */
  totals?: ReadonlyArray<string>;
  /** Gap between slots, as a fraction of the slot. @default 0.3 */
  padding?: number;
  /** Widest a bar may grow, in pixels. @default 64 */
  maxBarWidth?: number;
  /** Whether the axis holds zero, where the totals rise from. @default true */
  zero?: boolean;
};

export type WaterfallBar = {
  key: string;
  series: ChartSeriesKey;
  index: number;
  slot: number;
  kind: "increase" | "decrease" | "total";
  /** Running total before this step. Zero for a subtotal. */
  from: number;
  /** Running total after this step. */
  to: number;
  /** The step, or the running total for a subtotal. */
  value: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The side the bar grows to. */
  end: "top" | "right" | "bottom" | "left";
  /** Where along the y scale to cut a total whose foot is off the axis. */
  cut: number | null;
};

export type WaterfallConnector = {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};

export type Waterfall = {
  bars: WaterfallBar[];
  connectors: WaterfallConnector[];
  /**
   * Lowest and highest running total, which the y domain must hold, and zero
   * unless `zero` is `false`.
   */
  extent: [number, number] | null;
};

/**
 * The value each row has on the axis: its own, or the running total for a
 * row named in `totals`. An opening total brings its own value.
 */
export function runningTotals<T>(
  rows: ReadonlyArray<T>,
  options: {
    x: (row: T, index: number) => unknown;
    y: (row: T, index: number) => number | null | undefined;
    totals: ReadonlyArray<string>;
  },
): Array<number | null | undefined>;

export type WaterfallExtentOptions<T> = {
  x: (row: T, index: number) => unknown;
  y: (row: T, index: number) => number | null | undefined;
  totals: ReadonlyArray<string>;
  labels: "none" | "auto";
  zero: boolean;
};

/** The part of the axis the bars need, room for their values included. */
export function waterfallExtent<T>(
  rows: ReadonlyArray<T>,
  options: WaterfallExtentOptions<T>,
): [number, number] | null;

/** Gray for totals and context, else good or bad, by the key of the bar. */
export function stepColors(
  bars: ReadonlyArray<WaterfallBar>,
  categories: ReadonlyArray<string>,
  options: {
    positive: "up" | "down";
    highlight?: ReadonlyArray<string | number>;
  },
): Map<string, string | undefined>;

/** A value with a minus sign, and a plus when `signed`. */
export function writeStep(
  value: number,
  format: (value: number) => string,
  options?: { signed?: boolean },
): string;

/** Room for the values, and for the gap in a cut total. */
export function withRoom(
  extent: [number, number] | null,
  labels: "none" | "auto",
  zero: boolean,
): [number, number] | null;

/**
 * Walk the first visible series as a running total. Each bar floats from
 * the total before it to the total after it. A slot named in `totals` is a
 * subtotal: its bar rises from zero to the running total, and its own value
 * is ignored. A connector joins each bar's end to the next bar's start.
 */
export function buildWaterfall(
  groups: ReadonlyArray<ChartGroup<unknown>>,
  scales: ChartScales,
  options?: WaterfallOptions,
): Waterfall;
