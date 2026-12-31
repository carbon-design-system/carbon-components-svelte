// @ts-check
import { noop } from "./noop.js";
import { observeResize } from "./shared-observer.js";

const BELOW = "bx--slider-container--inputs-below";

/**
 * Puts both inputs of a range slider on a line under the track where one
 * line has no room for all of its parts. CSS alone can't change their order
 * when the line breaks, since the slider takes its width from its content.
 *
 * `key` changes with each part of the line that has another width. An empty
 * one turns this off.
 * @param {HTMLElement} node
 * @param {string} key
 */
export function inputsBelow(node, key) {
  let currentKey = key;
  let stop = noop;

  function measure() {
    const wasBelow = node.classList.contains(BELOW);
    // Under the track they always fit, so measure them on one line.
    node.classList.remove(BELOW);
    const [first, second] = /** @type {NodeListOf<HTMLElement>} */ (
      node.querySelectorAll(":scope > .bx--slider-text-input-wrapper")
    );
    const isBelow = first.offsetTop !== second.offsetTop;
    node.classList.toggle(BELOW, isBelow);
    if (isBelow === wasBelow) return;
    // The new height in this same frame would be reported as a
    // ResizeObserver loop.
    stop();
    const frame = requestAnimationFrame(observe);
    stop = () => cancelAnimationFrame(frame);
  }

  function observe() {
    stop = observeResize(node, measure);
  }

  if (key) observe();

  return {
    /** @param {string} next */
    update(next) {
      if (next === currentKey) return;
      currentKey = next;
      stop();
      stop = noop;
      if (next) observe();
      else node.classList.remove(BELOW);
    },
    destroy() {
      stop();
    },
  };
}
