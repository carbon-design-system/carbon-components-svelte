// @ts-check

/**
 * Inputs whose validity message a parent sets, such as those in a
 * `NumberRangeInput`. The field itself leaves it alone.
 * @type {WeakSet<HTMLInputElement>}
 */
const claimed = new WeakSet();

/** @param {HTMLInputElement | null | undefined} input */
export function claimValidity(input) {
  if (input) claimed.add(input);
}

/** @param {HTMLInputElement} input */
export const isValidityClaimed = (input) => claimed.has(input);
