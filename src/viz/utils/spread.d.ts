import type { Accessor } from "./accessor.js";
import type { ReplacedWords, SummaryWords } from "./describe.js";
import type { BoxStats } from "./quantiles.js";
import type { VizColor } from "./tokens.js";

/** The statistics of a group, and what they come from. */
export type SpreadGroup<T = unknown> = BoxStats & {
  x: string;
  values: ReadonlyArray<number | null | undefined>;
  rows: ReadonlyArray<T>;
};

/** One statistic of a group: what the chart selects and reads out. */
export type SpreadRow<T = unknown> = {
  /** The group. */
  x: string;
  stat: "max" | "q3" | "median" | "q1" | "min";
  value: number;
  /** The rows of the group. */
  rows: ReadonlyArray<T>;
};

/** A group, as the events have it. */
export type SpreadPick<T = unknown> = {
  /** The name of the group. */
  group: string;
  /** The rows of the group. */
  rows: ReadonlyArray<T>;
};

/** The names of the statistics. */
export type StatLabels = {
  max?: string;
  q3?: string;
  median?: string;
  q1?: string;
  min?: string;
  count?: string;
};

export type SpreadOptions = {
  statLabels: StatLabels;
  /** The color of all groups. Defaults to that of a single series. */
  color: VizColor | undefined;
  /** Words for the summary, in place of the default ones. */
  summary: Partial<SummaryWords> | undefined;
  write: (value: number) => string;
};

export type Spread<T> = {
  rows: SpreadRow<T>[];
  series: (row: SpreadRow<T>) => string;
  colors: Record<string, VizColor>;
  /** What the `Chart` selects for a group, or `null` without such a group. */
  pointOf: (
    group: string | null,
  ) => { series: string; index: number; key: string } | null;
  counts: ReadonlyMap<string, number>;
  countLabel: string;
  summary: ReplacedWords;
};

/** The statistics of each group, in the order the groups come up. */
export function summarizeGroups<T>(
  rows: ReadonlyArray<T>,
  options: {
    x: Accessor<T, string | number>;
    y: Accessor<T, number | null | undefined>;
  },
): SpreadGroup<T>[];

/** The rows, colors and words that a `Chart` draws the groups with. */
export function describeSpread<T>(
  groups: ReadonlyArray<SpreadGroup<T>>,
  options: SpreadOptions,
): Spread<T>;

/** What an event says about a group. */
export function pickOf<T>(row: SpreadRow<T>): SpreadPick<T>;

/** Whether there are enough values, five, to draw how they spread. */
export function hasShape(
  values: ReadonlyArray<number | null | undefined>,
): boolean;

/**
 * The words of a chart that shows how groups spread: how many there are, then
 * the highest and the lowest median.
 */
export function medianWords(
  groups: ReadonlyArray<{ x: string; median: number }>,
  options: {
    write: (value: number) => string;
    words?: Partial<SummaryWords>;
  },
): ReplacedWords;

/** The most decimals any value is written with, two for all but tiny values. */
export function decimalsOf(
  values: ReadonlyArray<number | null | undefined>,
): number;
