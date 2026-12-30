type Read<T> = (row: T, index: number) => number | null | undefined;

/** The pooled estimate, with both ends of its range. */
export type ForestOverall = { estimate: number; lo: number; hi: number };

export type ForestOptions<T> = {
  label: (row: T, index: number) => string | number;
  estimate: Read<T>;
  lo: Read<T>;
  hi: Read<T>;
  weight?: Read<T>;
  /** The value of no effect: 0 for a difference, 1 for a ratio. */
  nullValue?: number;
};

export type ForestRow<T> = {
  /** The label, with a number where two rows share it. */
  key: string;
  label: string;
  estimate: number;
  lo: number | null;
  hi: number | null;
  weight: number | null;
  /** Whether the range leaves the value of no effect out. */
  clear: boolean;
  datum: T;
  /** The position in the data. */
  index: number;
};

export type ForestPlace = {
  overall: ForestOverall | null;
  nullValue?: number;
  /** Falls back to linear where a value isn't above zero. */
  scale: "linear" | "log";
  width: number;
  rowHeight: number;
};

export type Forest = {
  rows: Array<{
    y: number;
    x: number;
    x0: number | null;
    x1: number | null;
    /** The side of the marker. */
    size: number;
  }>;
  /** Where the pooled estimate is, with one. */
  overall: { x: number; y: number } | null;
  /** The path of the pooled estimate, or nothing. */
  diamond: string;
  isOverallClear: boolean;
  nullX: number | null;
  ticks: Array<{ value: number; x: number }>;
  height: number;
};

/**
 * The rows with an estimate. The end of a range that isn't known stays
 * `null`, and one on the wrong side of the estimate moves to it.
 */
export function readForest<T>(
  rows: ReadonlyArray<T>,
  options: ForestOptions<T>,
): ForestRow<T>[];

/**
 * Places the rows on one scale that holds every range and the value of no
 * effect. The area of a marker follows its weight.
 */
export function placeForest<T>(
  rows: ReadonlyArray<ForestRow<T>>,
  options: ForestPlace,
): Forest;
