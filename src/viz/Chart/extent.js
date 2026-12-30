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
  /** @type {[number, number] | null} */
  let held = null;
  return {
    /** @param {[number, number] | null} next */
    set(next) {
      if (next?.[0] === held?.[0] && next?.[1] === held?.[1]) return;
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
