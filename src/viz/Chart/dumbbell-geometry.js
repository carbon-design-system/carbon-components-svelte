// @ts-check
// Pair geometry for the `ChartDumbbells` mark, kept out of the component so
// a test can count how often it runs.

import { yScaleOf } from "./model.js";

/**
 * The two series a dumbbell joins: those named, or else the first two.
 *
 * @template {{ key: string | number }} Group
 * @param {ReadonlyArray<Group>} groups
 * @param {import("./dumbbell-geometry.d.ts").DumbbellOptions} [options]
 * @returns {[Group, Group] | null}
 */
export function pairOf(groups, { from, to } = {}) {
  const named = (/** @type {string | number | undefined} */ key) =>
    groups.find((group) => String(group.key) === String(key));
  const start =
    from === undefined
      ? groups.find((group) => String(group.key) !== String(to))
      : named(from);
  const end =
    to === undefined ? groups.find((group) => group !== start) : named(to);
  return start && end ? [start, end] : null;
}

/**
 * How far each slot goes from one series to the other.
 *
 * @type {typeof import("./dumbbell-geometry.d.ts").changesOf}
 */
export function changesOf(
  { groups, categories, bandValues },
  { from, to, hidden, label },
) {
  const pair = pairOf(
    groups.filter(({ key }) => !hidden.includes(key)),
    { from, to },
  );
  if (!pair) return [];
  const [start, end] = pair;
  const toIndex = new Map(Array.from(end.xs, (slot, k) => [slot, k]));
  return Array.from(start.xs).flatMap((slot, j) => {
    const change = end.ys[toIndex.get(slot) ?? -1] - start.ys[j];
    if (!Number.isFinite(change)) return [];
    const name = label
      ? label(bandValues?.[slot] ?? categories[slot])
      : categories[slot];
    return [{ name, change }];
  });
}

/**
 * One dumbbell per slot: a dot at the `from` series' value, a dot at the
 * `to` series' value, and a bar between them. A slot missing either value
 * draws nothing. `along` values run along the x scale and `start` and `end`
 * along the y scale, so either orientation draws from the same numbers.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} groups
 * @param {import("./model.js").ChartScales} scales
 * @param {import("./dumbbell-geometry.d.ts").DumbbellOptions} [options]
 * @returns {import("./dumbbell-geometry.d.ts").Dumbbell[]}
 */
export function buildDumbbells(groups, scales, options) {
  const pair = pairOf(
    groups.filter((group) => !group.hidden),
    options,
  );
  if (!pair) return [];
  const [from, to] = pair;

  /** @type {Map<number, number>} */
  const toIndex = new Map();
  for (let j = 0; j < to.xs.length; j++) toIndex.set(to.xs[j], j);
  const fromScale = yScaleOf(scales, from);
  const toScale = yScaleOf(scales, to);

  /** @type {import("./dumbbell-geometry.d.ts").Dumbbell[]} */
  const out = [];
  for (let j = 0; j < from.xs.length; j++) {
    const slot = from.xs[j];
    const k = toIndex.get(slot);
    if (k === undefined) continue;
    const a = from.ys[j];
    const b = to.ys[k];
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const along = scales.x.map(slot);
    const start = fromScale.map(a);
    const end = toScale.map(b);
    if (![along, start, end].every(Number.isFinite)) continue;
    out.push({
      slot,
      fromKey: `${from.key}:${from.keys[j]}`,
      toKey: `${to.key}:${to.keys[k]}`,
      along,
      start,
      end,
      from: a,
      to: b,
      fromColor: from.color,
      toColor: to.color,
    });
  }
  return out;
}
