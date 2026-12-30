// @ts-check

/** Floating point sums land a hair short of the threshold. */
const EPSILON = 1e-9;

/**
 * The categories largest first, each with the share of the total up to and
 * including it, and the few at the front that make up the `threshold`.
 * A category without a value above zero has no share, so it is left out.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./pareto.d.ts").ParetoOptions<T>} options
 * @returns {import("./pareto.d.ts").Pareto<T>}
 */
export function buildPareto(rows, { x, y, threshold }) {
  /** @type {Map<string, { category: string; value: number; datum: T }>} */
  const byCategory = new Map();
  rows.forEach((datum, i) => {
    const value = Number(y(datum, i));
    if (!(value > 0)) return;
    const category = String(x(datum, i));
    const entry = byCategory.get(category);
    if (entry) entry.value += value;
    else byCategory.set(category, { category, value, datum });
  });
  const sorted = [...byCategory.values()].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((sum, { value }) => sum + value, 0);
  /** @type {string[]} */
  const few = [];
  let running = 0;
  const causes = sorted.map((entry) => {
    if (running / total < threshold - EPSILON) few.push(entry.category);
    running += entry.value;
    return { ...entry, share: running / total };
  });
  return { causes, few };
}
