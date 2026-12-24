// @ts-check
import { tick } from "svelte";
import { get, writable } from "svelte/store";

/**
 * The open modal dialogs, in the order they opened. Each is a function, as
 * a dialog can open before its element is in the page.
 * @type {import("svelte/store").Writable<Array<() => Element | null | undefined>>}
 */
export const openDialogs = writable([]);

/**
 * @param {() => Element | null | undefined} getElement
 * @returns {() => void} Call it once focus is back on the page.
 */
export function addOpenDialog(getElement) {
  openDialogs.update((dialogs) => [...dialogs, getElement]);
  tick().then(() => {
    if (get(openDialogs).includes(getElement))
      openDialogs.update((d) => [...d]);
  });
  return () => {
    openDialogs.update((dialogs) => dialogs.filter((d) => d !== getElement));
  };
}

/**
 * Whether a modal dialog keeps the user from `node`.
 * @param {Array<() => Element | null | undefined>} dialogs
 * @param {Element | null} node
 * @returns {boolean}
 */
export function isBehindDialog(dialogs, node) {
  const front = dialogs[dialogs.length - 1];
  return front !== undefined && !front()?.contains(node);
}
