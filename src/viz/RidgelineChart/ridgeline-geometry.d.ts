export type RidgeOptions<T> = {
  x: (row: T, index: number) => number | null | undefined;
  series: (row: T, index: number) => string | number;
  label?: (row: T, index: number) => string | number;
  order: "none" | "median";
  /** One for all rows. Defaults to the middle one of what suits each. */
  bandwidth?: number;
};

export type Ridge<T> = {
  key: string;
  label: string;
  rows: ReadonlyArray<T>;
  /** Finite values. */
  count: number;
  median: number | null;
  /** The value that comes up most, of five values or more. */
  peak: number | null;
  /** The curve, in values and densities. Empty under five values. */
  points: ReadonlyArray<{ x: number; y: number }>;
  /** The values that are too few for a curve. */
  dots: ReadonlyArray<number>;
};

export type Ridges<T> = {
  ridges: Ridge<T>[];
  domain: [number, number];
  /** The largest density of any row. */
  top: number;
};

export type PlacedRidge = {
  /** The line the ridge stands on. */
  y: number;
  /** Under the curve, down to that line. */
  area: string;
  /** The curve alone, where it rises from that line. */
  line: string;
  /** The top of the line at the median. */
  median: { x: number; y: number } | null;
  /** Where the values stand that are too few for a curve. */
  dots: Array<{ index: number; x: number }>;
};

/** The curve of each series. Knows no pixels, so a resize only places it. */
export function measureRidges<T>(
  rows: ReadonlyArray<T>,
  options: RidgeOptions<T>,
): Ridges<T>;

/**
 * Where each row stands and the paths of its ridge, which may rise into the
 * row above by `overlap` of a row.
 */
export function placeRidges<T>(
  measured: Ridges<T>,
  options: { width: number; rowHeight: number; overlap: number },
): PlacedRidge[];
