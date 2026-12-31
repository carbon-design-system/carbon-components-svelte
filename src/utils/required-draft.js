// @ts-check

/**
 * Inputs whose validity message says that a value is missing, not that their
 * text is wrong. `createForm` has its own message for that.
 * @type {WeakSet<HTMLInputElement>}
 */
const drafts = new WeakSet();

/**
 * Blocks a submit while a required field holds text that isn't in its value
 * yet: the text alone would satisfy `required`.
 *
 * @param {HTMLInputElement | null | undefined} input
 * @param {string} message Empty when nothing is missing.
 */
export function setRequiredDraft(input, message) {
  if (!input) return;
  input.setCustomValidity(message);
  if (message) drafts.add(input);
  else drafts.delete(input);
}

/** @param {Element} input */
export const isRequiredDraft = (input) =>
  drafts.has(/** @type {HTMLInputElement} */ (input));
