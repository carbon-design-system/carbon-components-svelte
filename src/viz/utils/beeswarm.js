// @ts-check
// Beeswarm placement: one dot per value along an axis, pushed sideways
// only as far as needed so no two overlap.

/**
 * An offset across the axis for each value, given its position along it.
 * Dots are placed from the median out, each as near the axis line as the
 * dots around it leave free.
 *
 * @param {ReadonlyArray<number>} positions Positions along the axis, in pixels.
 * @param {number} radius
 * @returns {number[]} An offset across the axis per position, in pixels.
 */
export function beeswarm(positions, radius) {
  const order = positions
    .map((along, index) => ({ along, index }))
    .filter((entry) => Number.isFinite(entry.along))
    .sort((a, b) => a.along - b.along);
  const middle = order[Math.floor(order.length / 2)]?.along ?? 0;
  order.sort((a, b) => Math.abs(a.along - middle) - Math.abs(b.along - middle));
  const out = new Array(positions.length).fill(Number.NaN);
  const gap = radius * 2;
  /** @type {Map<number, Array<{ along: number; across: number }>>} */
  const rows = new Map();
  for (const { along, index } of order) {
    // Only dots within a diameter along the axis can collide.
    const row = Math.floor(along / gap);
    /** @type {Array<[number, number]>} */
    const taken = [];
    for (const at of [row - 1, row, row + 1]) {
      for (const other of rows.get(at) ?? []) {
        const apart = Math.abs(along - other.along);
        if (apart >= gap) continue;
        const reach = Math.sqrt(gap * gap - apart * apart);
        taken.push([other.across - reach, other.across + reach]);
      }
    }
    const up = freeFrom(taken);
    const down = freeFrom(taken.map(([from, to]) => [-to, -from]));
    const across = up < down ? up : down === 0 ? 0 : -down;
    const mates = rows.get(row);
    if (mates) mates.push({ along, across });
    else rows.set(row, [{ along, across }]);
    out[index] = across;
  }
  return out;
}

/**
 * The lowest offset from 0 up that lies in none of the ranges.
 * @param {Array<[number, number]>} taken
 */
function freeFrom(taken) {
  let at = 0;
  for (const [from, to] of taken.sort((a, b) => a[0] - b[0])) {
    if (from > at - 1e-6) break;
    if (to > at + 1e-6) at = to;
  }
  return at;
}
