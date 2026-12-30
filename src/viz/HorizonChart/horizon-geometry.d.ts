export type HorizonOptions<T> = {
  x: (row: T, index: number) => Date | number;
  y: (row: T, index: number) => number | null | undefined;
  series?: (row: T, index: number) => string | number;
  /** How many layers each series is cut into. */
  bands: number;
  /** The value that fills every layer. Defaults to the largest, rounded up. */
  max?: number;
};

export type HorizonSeries = {
  key: string;
  /** Ascending. */
  xs: number[];
  /** `NaN` for a missing value. */
  ys: number[];
  /** The value at each x. */
  at: Map<number, number>;
};

export type Horizon = {
  series: HorizonSeries[];
  /** Every x once, ascending. */
  xs: number[];
  domain: [number, number];
  /** Whether x is a `Date`. */
  timed: boolean;
  /** The value that fills every layer. */
  top: number;
  bands: number;
  /** Whether any value is below zero. */
  signed: boolean;
};

export type HorizonBand = {
  /** From 1 for the layer at zero, and from -1 down for values below it. */
  level: number;
  d: string;
};

/** Group the rows by series. Knows no pixels, so a resize only places them. */
export function readHorizon<T>(
  rows: ReadonlyArray<T>,
  options: HorizonOptions<T>,
): Horizon;

/**
 * The layers of a series, each drawn at the full height of the row. What is
 * over or under a layer runs out of the row, so the row has to clip it.
 */
export function foldSeries(
  series: HorizonSeries,
  options: {
    top: number;
    bands: number;
    height: number;
    map: (x: number) => number;
  },
): HorizonBand[];
