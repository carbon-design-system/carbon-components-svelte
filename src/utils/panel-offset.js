// @ts-check
import { observeResize } from "./shared-observer.js";
import { addPooledListener } from "./window-listener-pool.js";

/** The width of a toast and its two 1rem margins. */
const MIN_ROOM = 320;

/** @type {Map<HTMLElement, "left" | "right">} */
const panels = new Map();

/** @param {"left" | "right"} side */
function publish(side) {
  let offset = 0;
  for (const [node, docked] of panels) {
    if (docked !== side) continue;
    const width = Math.round(node.getBoundingClientRect().width);
    if (window.innerWidth - width >= MIN_ROOM) offset = Math.max(offset, width);
  }
  const { style } = document.documentElement;
  const property = `--ccs-panel-offset-${side}`;
  if (offset > 0) style.setProperty(property, `${offset}px`);
  else style.removeProperty(property);
}

/**
 * Publish the width of a panel fixed to a side of the window as
 * `--ccs-panel-offset-left` or `--ccs-panel-offset-right` on `<html>`, so
 * other fixed parts stand beside it. The widest panel on a side counts. A
 * panel that leaves no room for a toast beside it does not.
 *
 * @param {HTMLElement} node
 * @param {"left" | "right"} side
 * @returns {() => void} Call when the panel closes.
 */
export function publishPanelOffset(node, side) {
  panels.set(node, side);
  const sync = () => publish(side);
  sync();
  const stopObserving = observeResize(node, sync);
  const stopListening = addPooledListener("resize", sync);
  return () => {
    stopObserving();
    stopListening();
    panels.delete(node);
    sync();
  };
}
