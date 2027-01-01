// @ts-check

import { DEFAULT_VIRTUAL_LIST_CONFIG } from "../utils/virtualize.js";

/**
 * Options that PageUp/PageDown move the highlight by in an open menu
 * (APG combobox/listbox: "about 10 options").
 */
export const MENU_PAGE_STEP = 10;

/**
 * Max height values for listbox/dropdown menus by size.
 * @type {Readonly<{ xs: string; sm: string; md: string; lg: string; xl: string }>}
 */
export const MENU_MAX_HEIGHT = Object.freeze({
  xs: "8.25rem",
  sm: "11rem",
  md: "13.75rem",
  lg: "16.5rem",
  xl: "16.5rem",
});

/**
 * Max height of a menu whose options have two lines, for every size: 5.5
 * options, as in `MENU_MAX_HEIGHT`. Matches css/_list-box-two-line.scss.
 */
export const TWO_LINE_MENU_MAX_HEIGHT = "19.25rem";

/**
 * The least height of an option or a menu item with a coarse pointer (px).
 * Matches css/_touch-rows.scss.
 */
const TOUCH_ROW_HEIGHT = 44;

/** Height of 5.5 options of `TOUCH_ROW_HEIGHT`. */
const TOUCH_MENU_MAX_HEIGHT = "15.125rem";

/** @type {MediaQueryList | undefined} */
let coarsePointer;

/**
 * The height a row really has: with a coarse pointer, CSS makes it at least
 * `TOUCH_ROW_HEIGHT`.
 * @param {number} height In pixels
 * @returns {number}
 */
export function fitTouchRow(height) {
  if (typeof window === "undefined") return height;
  coarsePointer ??= window.matchMedia?.("(pointer: coarse)");
  return coarsePointer?.matches ? Math.max(height, TOUCH_ROW_HEIGHT) : height;
}

/**
 * Get the max height for a listbox/dropdown menu based on size.
 * @param {"xs" | "sm" | "md" | "lg" | "xl"} [size] - The size variant
 * @param {{ twoLine?: boolean }} [options] - Pass `twoLine: true` when the options have two lines
 * @returns {string} The max height in rem units
 */
export function getMenuMaxHeight(size = "md", { twoLine = false } = {}) {
  if (twoLine) return TWO_LINE_MENU_MAX_HEIGHT;
  const height = MENU_ITEM_HEIGHT[size];
  return fitTouchRow(height) > height
    ? TOUCH_MENU_MAX_HEIGHT
    : MENU_MAX_HEIGHT[size];
}

/**
 * Menu item heights (px) by size. Matches `.bx--list-box__menu-item` in
 * carbon-components (xs 1.5rem, sm 2rem, md 2.5rem, lg/xl 3rem).
 * @type {Readonly<{ xs: number; sm: number; md: number; lg: number; xl: number }>}
 */
export const MENU_ITEM_HEIGHT = Object.freeze({
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 48,
});

/**
 * Fluid menu item height (px). Matches `$spacing-10` (4rem) on
 * `.bx--list-box__menu-item` in css/_fluid-list-box.scss. Same height for every
 * size; condensed fluid uses the size-based heights in MENU_ITEM_HEIGHT.
 */
export const FLUID_MENU_ITEM_HEIGHT = 64;

/**
 * Height of an option in a menu whose options have two lines (px), for every
 * size. Matches css/_list-box-two-line.scss.
 */
export const TWO_LINE_MENU_ITEM_HEIGHT = 56;

/**
 * Get the menu item height in pixels for a listbox/dropdown.
 * @param {"xs" | "sm" | "md" | "lg" | "xl"} [size] - The size variant
 * @param {{ fluid?: boolean, twoLine?: boolean }} [options] - Pass `fluid: true` for FLUID_MENU_ITEM_HEIGHT, or `twoLine: true` for TWO_LINE_MENU_ITEM_HEIGHT
 * @returns {number} The item height in pixels
 */
export function getMenuItemHeight(
  size = "md",
  { fluid = false, twoLine = false } = {},
) {
  if (fluid) return FLUID_MENU_ITEM_HEIGHT;
  if (twoLine) return TWO_LINE_MENU_ITEM_HEIGHT;
  return fitTouchRow(MENU_ITEM_HEIGHT[size] ?? MENU_ITEM_HEIGHT.md);
}

/**
 * Whether a listbox menu's options should be windowed. `virtualize={false}`
 * refuses however long the list runs, supplying the prop at all asks for it,
 * and with no prop a long enough list opts itself in.
 *
 * Separate from the windowing update because `ComboBox` needs the answer before
 * it can work out which options that update receives.
 *
 * @param {Object} options
 * @param {ArrayLike<unknown>} options.items The consumer's own items rather
 * than the filtered subset, windowing being a property of the collection
 * supplied and not of what a keystroke narrows it to.
 * @param {boolean | object | undefined} options.virtualize
 * @returns {boolean}
 */
export function shouldVirtualizeMenu({ items, virtualize }) {
  if (virtualize === false) return false;
  return (
    virtualize !== undefined ||
    items.length > DEFAULT_VIRTUAL_LIST_CONFIG.threshold
  );
}
