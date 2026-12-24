// @ts-check
// Scroll an item into view within its own scroll container (a menu, modal
// body, or side nav list) without scrolling the document.
//
// `Element.scrollIntoView` scrolls every scrollable ancestor up to the
// viewport, so a portaled menu would jump the whole page. In Chromium it also
// moves the sequential focus starting point to the item. This scopes the
// adjustment to the container and is a no-op when the container is not
// scrollable.

import { syncPinnedWindow } from "./virtual-window.js";

/**
 * Scroll `node` into view within its nearest scroll container matching
 * `containerSelector`, aligned like `Element.scrollIntoView`'s `block` option
 * (default `"nearest"`). Never scrolls the document.
 *
 * @param {HTMLElement} node
 * @param {string} [containerSelector] defaults to `[role="listbox"]`
 * @param {"start" | "center" | "end" | "nearest"} [block] defaults to `"nearest"`
 * @returns {void}
 */
export function scrollIntoViewWithin(
  node,
  containerSelector = '[role="listbox"]',
  block = "nearest",
) {
  const container = node.closest(containerSelector);
  if (!(container instanceof HTMLElement)) return;
  if (container.scrollHeight <= container.clientHeight) return;

  const itemRect = node.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();

  if (block === "start") {
    container.scrollTop += itemRect.top - containerRect.top;
  } else if (block === "end") {
    container.scrollTop += itemRect.bottom - containerRect.bottom;
  } else if (block === "center") {
    container.scrollTop +=
      itemRect.top +
      itemRect.height / 2 -
      (containerRect.top + containerRect.height / 2);
  } else if (itemRect.top < containerRect.top) {
    container.scrollTop -= containerRect.top - itemRect.top;
  } else {
    // A sticky last line covers the end of the container.
    const covered =
      Number.parseFloat(getComputedStyle(container).scrollPaddingBottom) || 0;
    const past = itemRect.bottom - (containerRect.bottom - covered);
    if (past <= 0) return;
    container.scrollTop += past;
  }

  syncPinnedWindow(container, container.scrollTop);
}
