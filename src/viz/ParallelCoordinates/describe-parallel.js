// @ts-check

/** What a screen reader hears, so an app can translate it. */
export const PARALLEL_WORDS = {
  /** @param {number} rows @param {number} measures */
  size: (rows, measures) =>
    `${rows} ${rows === 1 ? "row" : "rows"}, ${measures} ${measures === 1 ? "measure" : "measures"}.`,
  /** @param {string} name @param {string} low @param {string} high */
  measure: (name, low, high) => `${name}: ${low} to ${high}.`,
  /** @param {number} count @param {number} total */
  inside: (count, total) => `${count} of ${total} rows in range.`,
  /** @param {string} name */
  lowest: (name) => `${name}, lowest`,
  /** @param {string} name */
  highest: (name) => `${name}, highest`,
  selected: "selected",
};
