// @ts-check

/**
 * Where `el` is in its `offsetParent`. `offsetTop` and `offsetLeft` leave out
 * how far a box between the two has scrolled, one without a position.
 * @param {HTMLElement} el
 * @returns {{ top: number; left: number }}
 */
export function scrolledOffset(el) {
  let top = el.offsetTop;
  let left = el.offsetLeft;
  const parent = el.offsetParent;
  for (
    let box = el.parentElement;
    box && box !== parent && box !== document.body;
    box = box.parentElement
  ) {
    top -= box.scrollTop;
    left -= box.scrollLeft;
  }
  return { top, left };
}
