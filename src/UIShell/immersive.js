// @ts-check
import { isImeComposition } from "../utils/ime-composition.js";
import { isModalDialog } from "../utils/modal-dialog.js";

/**
 * Depth of the band along the window's top and inline-start edges where a
 * resting pointer peeks the hidden shell (`$spacing-03`). A hot-zone element
 * would take clicks off the content under it, so the band is only measured.
 */
export const SHELL_EDGE_PX = 8;

const NON_TEXT_INPUT =
  /^(button|checkbox|radio|range|reset|submit|color|file|image)$/;

/**
 * Whether a pointer at `(x, y)` is in the band along the window's top edge
 * or its inline-start edge: the left one, or the right one under RTL.
 * @param {number} x
 * @param {number} y
 * @param {number} width The window's width.
 * @param {boolean} rtl
 * @returns {boolean}
 */
export function atShellEdge(x, y, width, rtl) {
  if (y < SHELL_EDGE_PX) return true;
  return rtl ? x >= width - SHELL_EDGE_PX : x < SHELL_EDGE_PX;
}

/**
 * @param {EventTarget | null} target
 * @returns {boolean}
 */
function isEditable(target) {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) {
    return !NON_TEXT_INPUT.test(target.type);
  }
  return (
    target.isContentEditable ||
    target.closest('[contenteditable]:not([contenteditable="false"])') !== null
  );
}

/**
 * @param {EventTarget | null} target
 * @returns {boolean}
 */
function inModalDialog(target) {
  if (document.body.classList.contains("bx--body--with-modal-open")) {
    return true;
  }
  for (
    let element = target instanceof Element ? target : null;
    element;
    element = element.parentElement
  ) {
    if (isModalDialog(element)) return true;
  }
  return false;
}

/**
 * Whether an Escape key press should end focus mode. The innermost layer
 * closes first: an Escape another handler prevented, one that cancels an IME
 * composition, one pressed in a text field or an editor (which may use
 * Escape itself) or inside an open modal dialog doesn't end it.
 * @param {KeyboardEvent} event
 * @returns {boolean}
 */
export function escapeEndsImmersive(event) {
  if (event.key !== "Escape" || event.defaultPrevented) return false;
  if (isImeComposition(event)) return false;
  const target = event.composedPath?.()[0] ?? event.target;
  return !isEditable(target) && !inModalDialog(target);
}
