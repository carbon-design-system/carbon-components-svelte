// @ts-check

/**
 * Guess the width of a short text in the 14px body type, for a server render
 * that has nothing to measure. IBM Plex Sans averages just over half an em.
 *
 * @param {string} text
 * @returns {string} A CSS length.
 */
export function estimateTextWidth(text) {
  return `${[...text].length * 0.5}rem`;
}
