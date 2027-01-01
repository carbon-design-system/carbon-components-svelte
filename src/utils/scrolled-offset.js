// @ts-check

/**
 * `offsetLeft` and the like are whole pixels, and a box beside text sits at a
 * fraction of one. Under a transform, a client rect has another scale.
 * @param {number} exact
 * @param {number} whole
 */
function exactOrWhole(exact, whole) {
  return Math.abs(exact - whole) <= 1 ? exact : whole;
}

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
  if (!parent) return { top, left };
  const from = parent.getBoundingClientRect();
  const to = el.getBoundingClientRect();
  return {
    top: exactOrWhole(
      to.top - from.top - parent.clientTop + parent.scrollTop,
      top,
    ),
    left: exactOrWhole(
      to.left - from.left - parent.clientLeft + parent.scrollLeft,
      left,
    ),
  };
}

/**
 * The size of `el` without its transform, to a fraction of a pixel.
 * @param {HTMLElement} el
 * @returns {{ width: number; height: number }}
 */
export function exactSize(el) {
  const { width, height } = el.getBoundingClientRect();
  return {
    width: exactOrWhole(width, el.offsetWidth),
    height: exactOrWhole(height, el.offsetHeight),
  };
}
