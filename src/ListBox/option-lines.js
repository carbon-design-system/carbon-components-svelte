// @ts-check

/**
 * @typedef {import("./option-lines.js").OptionLines} OptionLines
 */

/**
 * The second line of an option: why it can't be picked, or its description.
 * @param {OptionLines} item
 * @returns {string | undefined}
 */
export function secondLine(item) {
  return disabledReason(item) ?? (item.description || undefined);
}

/**
 * Why an option can't be picked, when the item says so.
 * @param {OptionLines | undefined} item
 * @returns {string | undefined}
 */
export function disabledReason(item) {
  return (item?.disabled && item.disabledReason) || undefined;
}

/**
 * Whether an option has a second line. Every option of the menu is as tall
 * as one with two then, so a windowed menu needs no measuring.
 * @param {ReadonlyArray<OptionLines>} items
 * @returns {boolean}
 */
export function hasSecondLine(items) {
  return items.some((item) => secondLine(item) !== undefined);
}
