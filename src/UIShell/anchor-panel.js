// @ts-check
import { observeResize } from "../utils/shared-observer.js";

/**
 * Svelte action: line up the end of a header panel with the end of its button.
 * Where the window has no room for that, the panel moves only as far as it
 * needs to. CSS reads the distance to the end of the header from
 * `--ccs-header-panel-end`.
 * @param {HTMLElement} node
 * @param {HTMLElement | null | undefined} button
 * @returns {{ destroy: () => void } | undefined}
 */
export function anchorPanel(node, button) {
  const header = node.closest(".bx--header");
  if (!button || !(header instanceof HTMLElement)) return;

  const place = () => {
    const bar = header.getBoundingClientRect();
    const anchor = button.getBoundingClientRect();
    const end =
      getComputedStyle(header).direction === "rtl"
        ? anchor.left - bar.left
        : bar.right - anchor.right;
    const room = bar.width - node.offsetWidth;
    node.style.setProperty(
      "--ccs-header-panel-end",
      `${Math.max(Math.min(end, room), 0)}px`,
    );
  };

  place();
  const unobserve = observeResize(header, place);
  return { destroy: unobserve };
}
