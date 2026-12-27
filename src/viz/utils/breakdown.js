// @ts-check
import { groupBy, toAccessor } from "./accessor.js";

/** @typedef {import("./breakdown.d.ts").BreakdownColumn} BreakdownColumn */
/** @typedef {import("./breakdown.d.ts").BreakdownDimension} BreakdownDimension */
/** @typedef {import("./breakdown.d.ts").BreakdownGroup} BreakdownGroup */

/**
 * @param {ReadonlyArray<any>} rows
 * @param {string} key
 */
function divides(rows, key) {
  return rows.some((row) => !Object.is(row[key], rows[0][key]));
}

/**
 * @param {import("./breakdown.d.ts").BreakdownInput<any>} input
 * @returns {BreakdownColumn[]}
 */
export function getBreakdown({
  rows,
  value,
  dimensions,
  path = [],
  next,
  limit = Number.POSITIVE_INFINITY,
  opened,
}) {
  const read = toAccessor(value);
  // Read once, so a function gets the index of the row in `rows`.
  const numbers = new Map(rows.map((row, i) => [row, Number(read(row, i))]));
  /** @param {ReadonlyArray<any>} part */
  const sum = (part) => {
    let total = 0;
    let size = 0;
    for (const row of part) {
      const number = numbers.get(row) ?? 0;
      if (!Number.isFinite(number)) continue;
      total += number;
      size += Math.abs(number);
    }
    // 0.1 + 0.2 - 0.3 is 5.6e-17, which would have a direction.
    return Math.abs(total) <= size * part.length * Number.EPSILON ? 0 : total;
  };

  /** @type {BreakdownColumn[]} */
  const columns = [];
  const whole = sum(rows);
  const used = new Set();
  /** @type {ReadonlyArray<any>} */
  let part = rows;
  let id = "";

  for (let depth = 0; depth <= path.length; depth += 1) {
    const current = part;
    /** @type {import("./breakdown.d.ts").BreakdownStep | undefined} */
    const step = path[depth];
    const options = dimensions.filter(
      ({ key }) =>
        !used.has(key) && (key === step?.key || divides(current, key)),
    );
    const dimension =
      options.find(({ key }) => key === (step ? step.key : next)) ??
      options[0] ??
      null;
    // Every group of the path was picked and nothing divides the last one.
    if (dimension === null && depth > 0) break;

    const total = depth === 0 ? whole : sum(current);
    const place = id;
    id = JSON.stringify([id, dimension?.key]);
    const parts = dimension
      ? groupBy(current, (row) => row[dimension.key])
      : new Map();
    const follows = dimension?.key === step?.key && parts.has(step?.value);

    columns.push({
      id,
      place,
      step: depth === 0 ? null : path[depth - 1],
      total,
      dimension,
      options,
      ...fold({
        groups: Array.from(parts, ([group, own]) => ({
          value: group,
          total: sum(own),
        })),
        forward: total < 0 ? -1 : 1,
        whole,
        limit: opened?.has(id) ? Number.POSITIVE_INFINITY : limit,
        follows,
        picked: step?.value,
      }),
    });

    if (!follows || !step) break;
    used.add(step.key);
    part = parts.get(step.value) ?? [];
    id = JSON.stringify([id, String(step.value)]);
  }

  return columns;
}

/**
 * @param {object} input
 * @param {{ value: any; total: number }[]} input.groups
 * @param {number} input.forward - The direction of the column.
 * @param {number} input.whole
 * @param {number} input.limit
 * @param {boolean} input.follows - `picked` is one of the groups.
 * @param {any} input.picked
 * @returns {Pick<BreakdownColumn, "groups" | "others" | "picked">}
 */
function fold({ groups, forward, whole, limit, follows, picked }) {
  /** @param {{ value: any }} group */
  const isPicked = (group) => follows && Object.is(group.value, picked);
  const bySize = Array.from(groups).sort(
    (a, b) => Math.abs(b.total) - Math.abs(a.total),
  );
  const kept = new Set(
    bySize.filter((group, i) => i < Math.max(1, limit) || isPicked(group)),
  );
  // One group takes no more room than "1 other" would.
  const folds = groups.length - kept.size > 1;
  const shown = folds ? groups.filter((group) => kept.has(group)) : groups;
  const rest = folds
    ? groups.reduce((n, group) => (kept.has(group) ? n : n + group.total), 0)
    : 0;
  const largest = shown.reduce(
    (max, group) => Math.max(max, Math.abs(group.total)),
    Math.abs(rest),
  );

  /**
   * @param {any} value
   * @param {number} total
   * @returns {BreakdownGroup}
   */
  const measure = (value, total) => ({
    value,
    total,
    pct: largest > 0 ? (Math.abs(total) / largest) * 100 : 0,
    against: total * whole < 0,
  });

  const sorted = Array.from(shown)
    .sort((a, b) => (b.total - a.total) * forward)
    .map((group) => measure(group.value, group.total));

  return {
    groups: sorted,
    others: folds
      ? { ...measure(undefined, rest), count: groups.length - kept.size }
      : null,
    picked: sorted.findIndex(isPicked),
  };
}
