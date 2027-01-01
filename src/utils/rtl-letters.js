// @ts-check
const RTL_LETTER = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

/**
 * Whether `text` has an Arabic, Hebrew or other right-to-left letter. In a
 * right-to-left page, such a text reads from the right even when it starts
 * with a Latin word, such as "API". A text with none reads from the left.
 * @param {string} text
 */
export function hasRtlLetters(text) {
  return RTL_LETTER.test(text);
}
