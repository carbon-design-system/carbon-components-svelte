// @ts-check
// A scale whose steps are the edges of bins, for a limit that divides them.

/**
 * The edges of the bins and the cells between them. A gap between two bins
 * becomes an empty cell, so nothing is missing from the scale.
 *
 * @param {ReadonlyArray<import("./bin.d.ts").Bin>} bins
 * @returns {import("./limit-scale.d.ts").LimitScale}
 */
export function getLimitScale(bins) {
  /** @type {number[]} */
  const edges = [];
  /** @type {import("./limit-scale.d.ts").LimitScale["cells"]} */
  const cells = [];
  for (const { x0, x1, count } of [...bins].sort((a, b) => a.x0 - b.x0)) {
    const last = edges.at(-1);
    if (last === undefined) {
      edges.push(x0);
    } else if (x0 > last) {
      edges.push(x0);
      cells.push({ x0: last, count: 0 });
    }
    // `bin` gives values that are all the same a bin without a width.
    if (x1 > x0) edges.push(x1);
    cells.push({ x0, count });
  }
  return { edges, cells };
}

/**
 * The index of the edge closest to `value`, the first without one.
 *
 * @param {ReadonlyArray<number>} edges
 * @param {number | null | undefined} value
 * @returns {number}
 */
export function nearestEdge(edges, value) {
  if (typeof value !== "number") return 0;
  // The last bin can be open: every edge is as far from `Infinity`.
  const last = edges.length - 1;
  if (value >= edges[last]) return last;
  let nearest = 0;
  for (let i = 1; i < edges.length; i++) {
    if (Math.abs(edges[i] - value) < Math.abs(edges[nearest] - value)) {
      nearest = i;
    }
  }
  return nearest;
}

/**
 * Where `value` is, from 0 to 1. Every cell is as wide as the next, however
 * much it covers. `null` past either end.
 *
 * @param {ReadonlyArray<number>} edges
 * @param {number} value
 * @returns {number | null}
 */
export function toShare(edges, value) {
  const steps = edges.length - 1;
  if (steps < 1 || !(value >= edges[0] && value <= edges[steps])) return null;
  let i = 0;
  while (i < steps - 1 && value >= edges[i + 1]) i++;
  if (value === edges[steps]) return 1;
  const width = edges[i + 1] - edges[i];
  const part = Number.isFinite(width) ? (value - edges[i]) / width : 0;
  return (i + part) / steps;
}
