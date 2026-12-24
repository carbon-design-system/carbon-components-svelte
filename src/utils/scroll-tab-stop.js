// @ts-check

/**
 * Give a box a tab stop while its content is wider than it, so a keyboard
 * can scroll it. Chrome and Firefox focus a scroller on their own, and Safari
 * doesn't. A box that fits adds no stop.
 * @param {HTMLElement} node
 * @returns {{ destroy?: () => void }}
 */
export function scrollTabStop(node) {
  const sync = () => {
    if (node.scrollWidth > node.clientWidth) node.tabIndex = 0;
    else node.removeAttribute("tabindex");
  };
  sync();
  if (typeof ResizeObserver === "undefined") return {};
  const observer = new ResizeObserver(sync);
  observer.observe(node);
  if (node.firstElementChild) observer.observe(node.firstElementChild);
  return { destroy: () => observer.disconnect() };
}
