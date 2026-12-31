// @ts-check
import { addPooledListener } from "../utils/window-listener-pool.js";

/** Between the field and the bar, with room for a focus ring. */
const GAP = 8;

const SCROLLS = /auto|scroll|overlay/;

/**
 * @param {Element} node
 * @returns {Element}
 */
function scrollerOf(node) {
  let parent = node.parentElement;
  while (parent && parent !== document.body) {
    if (SCROLLS.test(getComputedStyle(parent).overflowY)) return parent;
    parent = parent.parentElement;
  }
  return document.scrollingElement ?? document.documentElement;
}

/**
 * Scroll the field that has focus out from under a bar that sticks to the
 * bottom. Its message comes with it, as long as the field stays in view.
 *
 * @param {HTMLElement} bar
 */
export function clearFocus(bar) {
  const field = document.activeElement;
  if (!field || field === document.body || bar.contains(field)) return;
  const scroller = scrollerOf(bar);
  if (!scroller.contains(field)) return;

  const barBox = bar.getBoundingClientRect();
  const box = field.getBoundingClientRect();
  const item = field.closest(".bx--form-item") ?? field;
  const { bottom } = item.getBoundingClientRect();
  const isBeside = box.right <= barBox.left || box.left >= barBox.right;
  if (isBeside || box.top >= barBox.bottom || bottom <= barBox.top) return;

  const top =
    scroller === document.scrollingElement
      ? 0
      : scroller.getBoundingClientRect().top;
  const by = Math.min(bottom + GAP - barBox.top, box.top - GAP - top);
  if (by > 0) scroller.scrollBy({ top: by, behavior: "instant" });
}

/**
 * Svelte action for a sticky bar that never covers the field that has focus.
 *
 * @param {HTMLElement} bar
 */
export function keepFocusClear(bar) {
  let frame = 0;
  // A frame later, when the browser has scrolled to the field itself.
  const remove = addPooledListener("focusin", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!bar.inert) clearFocus(bar);
    });
  });
  return {
    destroy() {
      cancelAnimationFrame(frame);
      remove();
    },
  };
}
