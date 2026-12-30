export type TrendFit = {
  slope: number;
  intercept: number;
  /** How much of the spread the line explains, from 0 to 1. */
  r2: number;
  /** The lowest and the highest x. */
  from: number;
  to: number;
};

/**
 * The straight line that fits points best by least squares. `null` under
 * three points, or when every x is the same.
 */
export function fitLine(
  xs: ReadonlyArray<number>,
  ys: ReadonlyArray<number>,
): TrendFit | null;
