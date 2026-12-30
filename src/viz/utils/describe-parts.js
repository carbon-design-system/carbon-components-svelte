// @ts-check
// What a screen reader hears about a chart of parts of a whole.

/** The words, so an app can translate them. */
export const PART_WORDS = {
  /** @param {number} count @param {string} total */
  size: (count, total) =>
    `${count} ${count === 1 ? "part" : "parts"}, ${total} in all.`,
  /** @param {string} name @param {string} value */
  largest: (name, value) => `Largest: ${name}, ${value}.`,
  selected: "selected",
};
