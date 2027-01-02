// @ts-check
// What a screen reader hears about a chart of parts of a whole.

/** The words, so an app can translate them. */
export const PART_WORDS = {
  /** @param {number} count @param {string} total @param {string} [locale] */
  size: (count, total, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "part" : "parts"}, ${total} in all.`,
  /** @param {string} name @param {string} value */
  largest: (name, value) => `Largest: ${name}, ${value}.`,
  selected: "selected",
};

/** The same for a chart of the ways that people take. */
export const SEQUENCE_WORDS = {
  /** @param {number} count @param {string} total @param {string} [locale] */
  size: (count, total, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "step" : "steps"}, ${total} in all.`,
  /** @param {string} name @param {string} value */
  largest: (name, value) => `Most start at ${name}, ${value}.`,
  selected: "selected",
};

/** The same for a chart whose parts stand in columns. */
export const COLUMN_WORDS = {
  /** @param {number} columns @param {number} series */
  size: (columns, series) =>
    `${columns} ${columns === 1 ? "column" : "columns"}, ${series} series.`,
  /** @param {string} name @param {string} share */
  largest: (name, share) => `Widest: ${name}, ${share}.`,
  selected: "selected",
};
