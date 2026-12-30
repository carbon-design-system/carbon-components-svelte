// @ts-check
import { createTextMeasure } from "../../utils/clamp-middle.js";

/** The page rounds the width of a text and the canvas doesn't. */
const ROUNDING = 0.25;

/**
 * Svelte action for an empty text in the style of the labels. It hands `set` a
 * function that measures a label without a layout, and a new one when a font
 * arrives. Until then, and where there is no canvas, widths are estimated.
 * @param {Element} node
 * @param {(widthOf: (text: string) => number) => void} set
 */
export function measureLabels(node, set) {
  function update() {
    const measure = createTextMeasure(/** @type {HTMLElement} */ (node));
    if (measure("m") > 0) set((text) => measure(text) + ROUNDING);
  }
  update();
  document.fonts?.addEventListener("loadingdone", update);
  return {
    destroy() {
      document.fonts?.removeEventListener("loadingdone", update);
    },
  };
}
