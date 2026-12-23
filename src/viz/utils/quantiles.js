// @ts-check
// Quantiles.

/**
 * Quantile `p` in `[0, 1]` of an ascending array, by linear interpolation
 * (R type 7, the default in R, NumPy, and Excel). `NaN` for empty input.
 *
 * @param {ReadonlyArray<number>} sorted
 * @param {number} p
 * @returns {number}
 */
export function quantile(sorted, p) {
  const n = sorted.length;
  if (n === 0) return Number.NaN;
  if (p <= 0 || n === 1) return sorted[0];
  if (p >= 1) return sorted[n - 1];
  const position = (n - 1) * p;
  const lower = Math.floor(position);
  const fraction = position - lower;
  return sorted[lower] + (sorted[lower + 1] - sorted[lower]) * fraction;
}

/**
 * Finite entries of `values`, ascending, as a new array.
 *
 * @param {ReadonlyArray<number | null | undefined>} values
 * @returns {number[]}
 */
export function sortedFinite(values) {
  /** @type {number[]} */
  const out = [];
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (typeof value === "number" && Number.isFinite(value)) out.push(value);
  }
  return out.sort((a, b) => a - b);
}
