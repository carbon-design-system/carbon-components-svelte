// @ts-check

/**
 * What marks say about an x: about one of its series, or without `series`
 * about the x as a whole.
 *
 * @param {ReadonlyArray<import("./context.d.ts").ChartNote>} notes
 * @param {number} x
 * @param {string | number} [series]
 * @returns {string[]}
 */
export function notesAt(notes, x, series) {
  const labels = notes
    .filter((note) => note.x === x && note.series === series)
    .map((note) => note.label);
  return [...new Set(labels)];
}
