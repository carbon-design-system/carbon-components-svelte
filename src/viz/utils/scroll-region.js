// @ts-check
import { observeResize } from "./resize-pool.js";

/**
 * Make a box a tab stop while its content doesn't fit it, so the arrow keys
 * can scroll it.
 * @param {HTMLElement} node
 * @param {import("./scroll-region.d.ts").ScrollRegionOptions} options
 */
export function scrollRegion(node, options) {
  let current = options;

  function apply() {
    const { enabled, label } = current;
    const overflows =
      node.scrollWidth > node.clientWidth ||
      node.scrollHeight > node.clientHeight;
    if (enabled && overflows) {
      node.setAttribute("tabindex", "0");
      if (label) {
        node.setAttribute("role", "region");
        node.setAttribute("aria-label", label);
      }
      return;
    }
    for (const name of ["tabindex", "role", "aria-label"])
      node.removeAttribute(name);
  }

  const stops = [node, node.firstElementChild]
    .filter((element) => element !== null)
    .map((element) => observeResize(element, apply));

  return {
    /** @param {import("./scroll-region.d.ts").ScrollRegionOptions} next */
    update(next) {
      current = next;
      apply();
    },
    destroy() {
      for (const stop of stops) stop();
    },
  };
}
