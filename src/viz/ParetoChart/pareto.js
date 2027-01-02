// @ts-check
import { replaceSummary, SUMMARY_WORDS } from "../utils/describe.js";
import { formatPercent } from "../utils/format-compact.js";

/** The words, so an app can translate them. */
export const PARETO_WORDS = {
  /** @param {number} groups @param {string} [locale] */
  size: (groups, locale) =>
    `${groups.toLocaleString(locale)} ${groups === 1 ? "group" : "groups"}.`,
  /** @param {string} name @param {string} value */
  largest: (name, value) => `Largest: ${name}, ${value}.`,
  /** @param {number} count @param {number} share @param {string} [locale] */
  few: (count, share, locale) => {
    const part = formatPercent(share, { locale, digits: 0 });
    return count === 1
      ? `The first makes up ${part}.`
      : `The first ${count.toLocaleString(locale)} make up ${part}.`;
  },
};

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

/**
 * How many groups there are, the largest, and what the few at the front
 * make up. All of them make up everything, so that isn't said.
 *
 * @template T
 * @param {import("./pareto.d.ts").Pareto<T>} pareto
 * @param {{ write: (value: number) => string; words: import("./pareto.d.ts").ParetoWords; locale?: string }} options
 */
export function paretoWords({ causes, few }, { write, words, locale }) {
  const [first] = causes;
  const last = causes[few.length - 1];
  return replaceSummary(
    { ...SUMMARY_WORDS, size: () => words.size(causes.length, locale) },
    [
      first !== undefined && words.largest(first.category, write(first.value)),
      last !== undefined &&
        few.length < causes.length &&
        words.few(few.length, last.share, locale),
    ],
  );
}
