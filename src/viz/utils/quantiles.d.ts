/**
 * Quantile `p` in `[0, 1]` of an ascending array, by linear interpolation
 * (R type 7, the default in R, NumPy, and Excel). `NaN` for empty input.
 */
export function quantile(sorted: ReadonlyArray<number>, p: number): number;

/** Finite entries of `values`, ascending, as a new array. */
export function sortedFinite(
  values: ReadonlyArray<number | null | undefined>,
): number[];
