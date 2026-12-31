// @ts-check
import { addPooledListener } from "./window-listener-pool.js";

/**
 * An error that shows between mousedown and mouseup can move the pressed
 * button away, and the browser then fires no click.
 *
 * @param {HTMLElement} node
 * @param {(held: boolean) => void} onHold
 * @returns {{ destroy: () => void }}
 */
export function holdDuringPress(node, onHold) {
  /** @type {Array<() => void>} */
  let listeners = [];
  let held = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timeout;

  function stop() {
    clearTimeout(timeout);
    for (const remove of listeners) remove();
    listeners = [];
  }

  /** @param {Event} event */
  function press(event) {
    const { button } = /** @type {MouseEvent} */ (event);
    if (button !== 0) return;
    clearTimeout(timeout);
    held = true;
    onHold(true);
  }

  function release() {
    clearTimeout(timeout);
    if (!held) return;
    held = false;
    onHold(false);
    if (!node.contains(document.activeElement)) stop();
  }

  function start() {
    if (listeners.length > 0) return;
    listeners = [
      addPooledListener("mousedown", press, true),
      // The click comes after mouseup, in the same task.
      addPooledListener("mouseup", () => (timeout = setTimeout(release)), true),
      ...["click", "contextmenu", "dragend"].map((type) =>
        addPooledListener(type, release, true),
      ),
    ];
  }

  node.addEventListener("focusin", start);
  return {
    destroy() {
      node.removeEventListener("focusin", start);
      stop();
    },
  };
}
