// @ts-check
import { get } from "svelte/store";
import { isImeComposition } from "../utils/ime-composition.js";
import { isEditableTarget } from "../utils/is-editable-target.js";
import { isModalDialog } from "../utils/modal-dialog.js";
import { openDialogs } from "../utils/open-dialogs.js";

/**
 * Depth of the band along the window's top and inline-start edges where a
 * resting pointer brings back the hidden shell. An element there would take
 * clicks off the content under it, so the band is only measured.
 */
const SHELL_EDGE_PX = 8;

/**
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
 * @param {Element | null} element
 * @returns {boolean}
 */
function inModalDialog(element) {
  if (get(openDialogs).length > 0) return true;
  for (let node = element; node; node = node.parentElement) {
    if (isModalDialog(node)) return true;
  }
  return false;
}

/**
 * Whether an Escape is free for focus mode: no other handler used it, and it
 * wasn't pressed in a field, an editor or a modal dialog, which have uses of
 * their own for it.
 * @param {KeyboardEvent} event
 * @returns {boolean}
 */
export function isFreeEscape(event) {
  if (event.key !== "Escape" || event.defaultPrevented) return false;
  if (isImeComposition(event)) return false;
  const target = event.composedPath?.()[0] ?? event.target;
  if (!(target instanceof Element)) return true;
  if (isEditableTarget(target) || target.closest("select")) return false;
  return !inModalDialog(target);
}
