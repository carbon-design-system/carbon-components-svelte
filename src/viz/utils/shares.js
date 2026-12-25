// @ts-check
// Part-to-whole math: each item's share of the total, with a folded tail.

/**
 * How many of `count` units each share gets, by largest remainder: every
 * share takes the floor of its due, and the units left over go to the
 * largest fractions, so shares that sum to 1 get `count` units, and none is
 * off its exact due by a whole unit. A tie goes to the smaller part.
 *
 * @param {ReadonlyArray<number>} shares Fractions of the whole, summing to 1 or less.
 * @param {number} count
 * @returns {number[]}
 */
export function largestRemainder(shares, count) {
  const dues = shares.map((share) => Math.max(0, share) * count);
  const units = dues.map(Math.floor);
  let left = count - units.reduce((sum, n) => sum + n, 0);
  const order = shares
    .map((_, i) => i)
    .sort(
      (a, b) =>
        dues[b] - units[b] - (dues[a] - units[a]) ||
        units[a] - units[b] ||
        a - b,
    );
  for (const i of order) {
    if (left <= 0 || dues[i] <= units[i]) break;
    units[i]++;
    left--;
  }
  return units;
}

/**
 * Share of the total for each item, in input order. Negative and non-finite
 * values count as zero. With `maxSegments`, the first `maxSegments - 1` items
 * keep their own segment and the rest fold into one trailing segment, so sort
 * by value first to fold the smallest. With a `whole` above the total, shares
 * are of the whole, and `rest` is what no item takes. The rounded shares,
 * the rest included, add up to 100.
 *
 * @template {string | number} Id
 * @param {ReadonlyArray<import("./shares.d.ts").ShareItem<Id>>} items
 * @param {{ maxSegments?: number; otherLabel?: string; whole?: number }} [options]
 * @returns {import("./shares.d.ts").Shares<Id>}
 */
export function getShares(
  items,
  { maxSegments, otherLabel = "Other", whole = 0 } = {},
) {
  const n = items.length;
  const limit =
    maxSegments !== undefined && maxSegments >= 1 && n > maxSegments
      ? Math.floor(maxSegments) - 1
      : n;

  let total = 0;
  let folded = 0;
  /** @type {number[]} */
  const values = new Array(n);
  for (let i = 0; i < n; i++) {
    const value = items[i].value;
    values[i] = Number.isFinite(value) && value > 0 ? value : 0;
    total += values[i];
    if (i >= limit) folded += values[i];
  }

  const base = Math.max(total, Number.isFinite(whole) ? whole : 0);
  /** @type {import("./shares.d.ts").ShareSegment<Id>[]} */
  const segments = new Array(limit);
  for (let i = 0; i < limit; i++) {
    const share = base > 0 ? values[i] / base : 0;
    segments[i] = {
      item: items[i],
      items: null,
      value: values[i],
      share,
      pct: share * 100,
      rounded: 0,
      index: i,
    };
  }

  if (limit < n) {
    const share = base > 0 ? folded / base : 0;
    segments.push({
      item: {
        id: /** @type {Id} */ ("other"),
        label: otherLabel,
        value: folded,
      },
      items: items.slice(limit),
      value: folded,
      share,
      pct: share * 100,
      rounded: 0,
      index: limit,
    });
  }

  const rest = base - total;
  const restShare = base > 0 ? rest / base : 0;
  const rounded = largestRemainder(
    [...segments.map((segment) => segment.share), restShare],
    100,
  );
  segments.forEach((segment, i) => {
    segment.rounded = rounded[i];
  });

  return {
    total,
    rest,
    restShare,
    restRounded: rounded[segments.length],
    segments,
  };
}
