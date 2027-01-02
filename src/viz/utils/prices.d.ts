import type { Accessor } from "./accessor.js";
import type { ReplacedWords, SummaryWords } from "./describe.js";
import type { NumberFormat } from "./format-compact.js";
import type { VizColor } from "./tokens.js";

type Price = "open" | "high" | "low" | "close";

/** The prices of a period, and the row they come from. */
export type PricePeriod<T = unknown> = Record<Price, number> & {
  x: string;
  volume: number | null;
  datum: T;
};

/** One price of a period: what the chart selects and reads out. */
export type PriceRow<T = unknown> = {
  /** The period. */
  x: string;
  series: string;
  value: number | null;
  /** The row of the period. */
  datum: T;
};

/** A period, as the events have it. */
export type PricePick<T = unknown> = {
  /** The name of the period. */
  period: string;
  datum: T;
};

/** The names of the prices, and of what is computed from them. */
export type PriceLabels = {
  open?: string;
  high?: string;
  low?: string;
  close?: string;
  /** From the open to the close. */
  change?: string;
};

export type PriceOptions = {
  priceLabels: PriceLabels;
  yFormat: NumberFormat | undefined;
  locale: string | undefined;
  /** Words for the summary, in place of the default ones. */
  summary: Partial<SummaryWords> | undefined;
};

export type Prices<T> = {
  rows: PriceRow<T>[];
  colors: Record<string, VizColor>;
  labels: Required<PriceLabels>;
  /** The names of the prices, in the order they are listed. */
  names: string[];
  /** The format of the axis. Prices are never shortened: 2,400, not 2.4K. */
  format: NumberFormat;
  /** Writes a price with as many decimals as the others. */
  write: (value: number) => string;
  /** The change of each period by its name, with a sign. */
  changes: ReadonlyMap<string, string>;
  /** What the `Chart` selects for a period, or `null` without such a period. */
  pointOf: (
    period: string | null,
  ) => { series: string; index: number; key: string } | null;
  summary: ReplacedWords;
};

/**
 * The periods with all four prices, in the order they come up. Of two rows for
 * one period the last counts.
 */
export function readPeriods<T>(
  rows: ReadonlyArray<T>,
  options: Record<Price, Accessor<T, number | null | undefined>> & {
    x: Accessor<T, string | number>;
    volume?: Accessor<T, number | null | undefined>;
  },
): PricePeriod<T>[];

/** The rows, colors, formats and words that a `Chart` shows the periods with. */
export function describePrices<T>(
  periods: ReadonlyArray<PricePeriod<T>>,
  options: PriceOptions,
): Prices<T>;

/** What an event says about a period. */
export function pickPeriod<T>(row: PriceRow<T>): PricePick<T>;
