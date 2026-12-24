// @ts-check
import { getContext, onMount } from "svelte";
import { derived, get, readable } from "svelte/store";
import { noop } from "../utils/noop.js";

/** @typedef {import("./header-overflow.js").HeaderOverflowEntry} HeaderOverflowEntry */

/**
 * Let a header control move into the "More" menu of its `HeaderUtilities`.
 * Call `update` from a `$:` statement. Hide the control while `collapsed`,
 * and return focus to `focusTarget(ref)`: a hidden control can't take it.
 */
export function joinHeaderOverflow() {
  const utilities = getContext("carbon:HeaderUtilities");
  if (!utilities) {
    return {
      collapsed: readable(false),
      hintless: readable(false),
      /** @type {(entry: HeaderOverflowEntry) => void} */
      update: noop,
      /** @type {(node: HTMLElement | null) => HTMLElement | null} */
      focusTarget: (node) => node,
    };
  }

  /** @type {string} */
  const id = utilities.createId();
  /** @type {import("svelte/store").Readable<boolean>} */
  const collapsed = derived(
    /** @type {import("svelte/store").Readable<Set<string>>} */ (
      utilities.hidden
    ),
    (hidden) => hidden.has(id),
  );

  onMount(() => () => utilities.remove(id));

  return {
    collapsed,
    /** @type {import("svelte/store").Readable<boolean>} */
    hintless: utilities.hintless,
    /** @type {(entry: HeaderOverflowEntry) => void} */
    update: (entry) => utilities.set(id, entry),
    /** @type {(node: HTMLElement | null) => HTMLElement | null} */
    focusTarget: (node) => (get(collapsed) ? utilities.getMore() : node),
  };
}

/** Set on the header to let the product name and `HeaderSwitcher` shrink. */
export const BRAND_MIN_WIDTH = "--ccs-header-brand-min-width";

/**
 * @param {Element} element
 * @returns {boolean}
 */
export function isInFlow(element) {
  const { position } = getComputedStyle(element);
  return position !== "absolute" && position !== "fixed";
}

/**
 * By how much an element runs past either side of the header, in pixels.
 * @param {Element} header
 * @param {Element} element
 * @returns {number}
 */
export function overshoot(header, element) {
  const outer = header.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  return Math.max(inner.right - outer.right, outer.left - inner.left);
}

/**
 * The room the header has for its utilities, up to `wanted`. Asks for all of
 * it, so the product name wraps before a button goes, and reads the excess.
 * @param {HTMLElement} header
 * @param {HTMLElement} utilities
 * @param {number} wanted
 * @returns {number}
 */
export function headerRoom(header, utilities, wanted) {
  const previous = utilities.style.minWidth;
  utilities.style.minWidth = `${wanted}px`;
  const room = wanted - Math.max(0, overshoot(header, utilities));
  utilities.style.minWidth = previous;
  return room;
}
