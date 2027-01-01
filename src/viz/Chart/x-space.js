// @ts-check
// Where values stand along a linear or a log x axis, in even steps, for the
// math of hover, zoom, and the brush.

/** @type {WeakMap<ReadonlyArray<number>, number[]>} */
const logged = new WeakMap();

/**
 * @param {boolean} log
 * @param {number} value
 * @returns {number}
 */
export function toSpace(log, value) {
  return log ? Math.log10(value) : value;
}

/**
 * Back to a value. A logarithm and its power can differ in the last digit, so
 * a place that came from one of `known` gives that value.
 *
 * @param {boolean} log
 * @param {number} at
 * @param {ReadonlyArray<number>} [known]
 * @returns {number}
 */
export function fromSpace(log, at, known = []) {
  if (!log) return at;
  return known.find((value) => Math.log10(value) === at) ?? 10 ** at;
}

/**
 * The places of ascending `xs`. Computed once per array.
 *
 * @param {boolean} log
 * @param {ReadonlyArray<number>} xs
 * @returns {ReadonlyArray<number>}
 */
export function spacesOf(log, xs) {
  if (!log) return xs;
  let places = logged.get(xs);
  if (!places) {
    places = xs.map((x) => Math.log10(x));
    logged.set(xs, places);
  }
  return places;
}
