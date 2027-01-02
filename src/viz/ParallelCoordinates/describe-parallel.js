// @ts-check

/** What a screen reader hears, so an app can translate it. */
export const PARALLEL_WORDS = {
  /** @param {number} rows @param {number} measures @param {string} [locale] */
  size: (rows, measures, locale) =>
    `${rows.toLocaleString(locale)} ${rows === 1 ? "row" : "rows"}, ${measures.toLocaleString(locale)} ${measures === 1 ? "measure" : "measures"}.`,
  /** @param {string} name @param {string} low @param {string} high */
  measure: (name, low, high) => `${name}: ${low} to ${high}.`,
  /** @param {number} count @param {number} total @param {string} [locale] */
  inside: (count, total, locale) =>
    `${count.toLocaleString(locale)} of ${total.toLocaleString(locale)} rows in range.`,
  /** @param {string} name */
  lowest: (name) => `${name}, lowest`,
  /** @param {string} name */
  highest: (name) => `${name}, highest`,
  selected: "selected",
};
