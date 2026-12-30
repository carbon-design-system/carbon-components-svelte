// @ts-check
// Rows of a bar that grows to both sides, kept out of the component so a test
// can check them.

/**
 * Split each row at one line. `order` runs from the strongest on one side to
 * the strongest on the other. A `middle` part lies half on each side, so an
 * undecided answer pushes neither.
 *
 * @template T
 * @param {ReadonlyArray<T>} data
 * @param {import("./diverging-geometry.d.ts").DivergingOptions<T>} options
 * @returns {import("./diverging-geometry.d.ts").Diverging}
 */
export function buildDiverging(data, options) {
  const { row, part, value, order, middle, share = true } = options;
  const at = middle === undefined ? -1 : order.indexOf(middle);
  const split = at >= 0 ? at : Math.floor(order.length / 2);
  /** @type {Map<string, Map<string, number>>} */
  const rows = new Map();
  data.forEach((entry, i) => {
    const name = String(part(entry, i));
    const amount = Number(value(entry, i));
    if (!order.includes(name) || !Number.isFinite(amount) || amount < 0) return;
    const key = String(row(entry, i));
    const parts = rows.get(key) ?? new Map();
    rows.set(key, parts.set(name, (parts.get(name) ?? 0) + amount));
  });

  const built = [...rows].map(([key, amounts]) => {
    const total = [...amounts.values()].reduce((a, b) => a + b, 0) || 1;
    const parts = order.map((name) => {
      const own = amounts.get(name) ?? 0;
      return { name, value: own, amount: share ? own / total : own };
    });
    const sum = (/** @type {number} */ from, /** @type {number} */ to) =>
      parts.slice(from, to).reduce((a, { amount }) => a + amount, 0);
    return {
      key,
      parts,
      left: sum(0, split),
      half: at >= 0 ? parts[at].amount / 2 : 0,
      right: sum(at >= 0 ? at + 1 : split, order.length),
    };
  });
  const left = Math.max(0, ...built.map((entry) => entry.left + entry.half));
  const right = Math.max(0, ...built.map((entry) => entry.right + entry.half));
  const span = left + right || 1;
  return {
    at,
    split,
    zero: (left / span) * 100,
    rows: built.map((entry) => ({
      key: entry.key,
      left: entry.left,
      right: entry.right,
      start: Math.max(0, ((left - entry.left - entry.half) / span) * 100),
      parts: entry.parts.map((own) => ({
        ...own,
        pct: (own.amount / span) * 100,
      })),
    })),
  };
}

/**
 * The step of a 17-step diverging ramp for each part: the strongest outside,
 * and none so light that it leaves the background.
 *
 * @param {ReadonlyArray<string>} order
 * @param {number} split
 * @param {string | undefined} middle
 * @returns {number[]}
 */
export function divergingSteps(order, split, middle) {
  const at = middle === undefined ? -1 : order.indexOf(middle);
  const from = at >= 0 ? at + 1 : split;
  const right = order.length - from;
  return order.map((_, i) => {
    if (i === at) return 9;
    if (i < split)
      return split === 1 ? 5 : 3 + Math.round((i * 3) / (split - 1));
    return right === 1 ? 13 : 12 + Math.round(((i - from) * 3) / (right - 1));
  });
}
