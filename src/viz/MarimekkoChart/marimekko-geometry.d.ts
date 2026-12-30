export type MarimekkoOptions<T> = {
  x: (row: T, index: number) => unknown;
  y: (row: T, index: number) => unknown;
  series: (row: T, index: number) => unknown;
  /** The size of a column, when it isn't the sum of its blocks. */
  xValue?: (row: T, index: number) => unknown;
  /** The series, from the top down. */
  keys: ReadonlyArray<string>;
  sort: "none" | "value";
  /** Of the blocks, in pixels. */
  width: number;
  height: number;
};

export type MarimekkoItem<T> = {
  /** The column and the series, as `"x/series"`. */
  id: string;
  x: string;
  series: string;
  value: number;
  /** The part of its column, 0 to 1. */
  share: number;
  /** The part of all that its column has, 0 to 1. */
  columnShare: number;
  rows: ReadonlyArray<T>;
};

export type MarimekkoColumn<T> = {
  key: string;
  size: number;
  share: number;
  x: number;
  width: number;
  cells: ReadonlyArray<MarimekkoItem<T> & { y0: number; height: number }>;
};

export type Marimekko<T> = {
  /** The sizes of all columns. */
  total: number;
  columns: ReadonlyArray<MarimekkoColumn<T>>;
};

/** Lay out a column per `x`, and a block per series in each. */
export function buildMarimekko<T>(
  rows: ReadonlyArray<T>,
  options: MarimekkoOptions<T>,
): Marimekko<T>;
