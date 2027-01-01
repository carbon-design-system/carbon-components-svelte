// @ts-check

/**
 * Keeps the lowest and the highest value of a mark on its axis. Registering
 * changes the domain, which may run the mark again: it is only done when the
 * extent itself moved, or it never settles.
 *
 * @param {(value: number) => () => void} include
 */
export function holdExtent(include) {
  /** @type {Array<() => void>} */
  let releases = [];
  /** @type {ReadonlyArray<number> | null} */
  let held = null;
  return {
    /** @param {ReadonlyArray<number> | null} next */
    set(next) {
      if (next?.join() === held?.join()) return;
      for (const release of releases) release();
      releases = next ? next.map((value) => include(value)) : [];
      held = next;
    },
  };
}

/**
 * The lowest and the highest finite value, or `null` without one.
 *
 * @param {Iterable<number | null | undefined>} values
 * @returns {[number, number] | null}
 */
export function extentOf(values) {
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return low <= high ? [low, high] : null;
}

/**
 * The extent of the values, with the lowest above zero when there are others:
 * a log axis starts from that one.
 *
 * @param {ReadonlyArray<number | null | undefined>} values
 * @returns {number[] | null}
 */
export function reachOf(values) {
  const extent = extentOf(values);
  if (!extent || extent[0] > 0) return extent;
  const above = extentOf(values.filter((value) => Number(value) > 0));
  return above ? [...extent, above[0]] : extent;
}
