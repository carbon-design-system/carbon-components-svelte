// @ts-check

/** Stands for the names that are left out. */
export const CUT = "…";

/** Between two names. */
export const SEPARATOR = " / ";

/**
 * The first name of a path to show in `room` pixels. Whole names go from the
 * start, since the last one says the most. It stays when it doesn't fit.
 * @param {ReadonlyArray<string>} names
 * @param {number} room
 * @param {(text: string) => number} measure
 * @returns {number}
 */
export function firstFittingName(names, room, measure) {
  for (let first = 0; first < names.length - 1; first++) {
    const shown = names.slice(first);
    if (first > 0) shown.unshift(CUT);
    // The names are measured as one text, and the page rounds each part.
    if (Math.ceil(measure(shown.join(SEPARATOR))) + 1 <= room) return first;
  }
  return Math.max(0, names.length - 1);
}
