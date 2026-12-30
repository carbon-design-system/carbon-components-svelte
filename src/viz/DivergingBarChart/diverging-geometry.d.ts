export type DivergingOptions<T> = {
  row: (entry: T, index: number) => unknown;
  part: (entry: T, index: number) => unknown;
  value: (entry: T, index: number) => unknown;
  /** The parts from one end to the other. Rows of another part are left out. */
  order: ReadonlyArray<string>;
  /** The part that lies half on each side. */
  middle?: string;
  /** Whether an amount is its share of the bar, from 0 to 1. @default true */
  share?: boolean;
};

export type DivergingPart = {
  name: string;
  /** As in the data. */
  value: number;
  /** The value, or its share of the bar. */
  amount: number;
  /** Width in percent of the plot. */
  pct: number;
};

export type DivergingRow = {
  key: string;
  parts: DivergingPart[];
  /** The sums of the two sides, without the middle. */
  left: number;
  right: number;
  /** Where the bar starts, in percent of the plot. */
  start: number;
};

export type Diverging = {
  /** Index of the middle part, or -1. */
  at: number;
  /** Index of the first part of the second side, or of the middle. */
  split: number;
  /** Where the line between the sides is, in percent of the plot. */
  zero: number;
  rows: DivergingRow[];
};

/** Bars that grow to both sides of one line. */
export function buildDiverging<T>(
  data: ReadonlyArray<T>,
  options: DivergingOptions<T>,
): Diverging;

/** The step of a 17-step diverging ramp for each part. */
export function divergingSteps(
  order: ReadonlyArray<string>,
  split: number,
  middle: string | undefined,
): number[];
