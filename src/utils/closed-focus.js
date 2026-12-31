// @ts-check
// Apart from `focus.js`, which imports Svelte: the calendar engine has to stay
// plain DOM code.

/**
 * The field that takes focus and stays closed, while focus moves.
 * @type {Element | null}
 */
let closedTarget = null;

/**
 * Run `focus`, which moves focus to `target`, without opening `target`.
 *
 * @param {Element} target
 * @param {() => void} focus
 */
export function keepClosed(target, focus) {
  closedTarget = target;
  try {
    focus();
  } finally {
    closedTarget = null;
  }
}

/**
 * Whether focus is moving to `node` through `focusClosed`.
 *
 * @param {Element | null | undefined} node
 * @returns {boolean}
 */
export function isClosedFocus(node) {
  return node != null && node === closedTarget;
}
