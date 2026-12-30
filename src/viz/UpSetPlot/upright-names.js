// @ts-check
import { observeResize } from "../utils/resize-pool.js";

const UPRIGHT = "bx--viz-upset--upright";

/**
 * Svelte action for the element around the table. It calls `set` with whether
 * a name of a set would be cut when all are written side by side.
 *
 * @param {HTMLElement} node
 * @param {{ names: ReadonlyArray<string>; set: (isCut: boolean) => void }} options
 */
export function uprightNames(node, options) {
  let { names, set } = options;
  let isScheduled = false;
  let isDestroyed = false;

  function measure() {
    isScheduled = false;
    const table = node.querySelector("table");
    if (isDestroyed || !table) return;
    // Upright names are never too wide, so they are measured the other way.
    const wasUpright = table.classList.contains(UPRIGHT);
    table.classList.remove(UPRIGHT);
    const isCut = Array.from(
      table.querySelectorAll(".bx--viz-upset__set-name"),
    ).some((name) => name.scrollWidth > name.clientWidth);
    table.classList.toggle(UPRIGHT, wasUpright);
    set(isCut);
  }
  function schedule() {
    if (isScheduled) return;
    isScheduled = true;
    queueMicrotask(measure);
  }

  schedule();
  const stop = observeResize(node, measure);
  document.fonts?.addEventListener("loadingdone", measure);
  return {
    /** @param {typeof options} next */
    update(next) {
      const isSame = next.names === names;
      ({ names, set } = next);
      if (!isSame) schedule();
    },
    destroy() {
      isDestroyed = true;
      stop();
      document.fonts?.removeEventListener("loadingdone", measure);
    },
  };
}
