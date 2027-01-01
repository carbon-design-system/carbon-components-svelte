/** Options that PageUp/PageDown move the highlight by in an open menu */
export declare const MENU_PAGE_STEP: number;

/** Max height values for listbox/dropdown menus by size */
export declare const MENU_MAX_HEIGHT: Readonly<{
  xs: string;
  sm: string;
  md: string;
  lg: string;
  xl: string;
}>;

/** Max height of a menu whose options have two lines, for every size */
export declare const TWO_LINE_MENU_MAX_HEIGHT: string;

/** The height a row really has: at least 44 with a coarse pointer, in pixels */
export declare function fitTouchRow(height: number): number;

/**
 * Get the max height for a listbox/dropdown menu based on size.
 * @param size - The size variant (defaults to "md" when undefined)
 * @param options - Pass `twoLine: true` when the options have two lines
 * @returns The max height in rem units
 */
export declare function getMenuMaxHeight(
  size?: "xs" | "sm" | "md" | "lg" | "xl",
  options?: { twoLine?: boolean },
): string;

/** Menu item heights (px) by size */
export declare const MENU_ITEM_HEIGHT: Readonly<{
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
}>;

/** Fluid menu item height (px). Same height for every size. */
export declare const FLUID_MENU_ITEM_HEIGHT: number;

/** Height of an option in a menu whose options have two lines (px) */
export declare const TWO_LINE_MENU_ITEM_HEIGHT: number;

/**
 * Get the menu item height in pixels for a listbox/dropdown size.
 * @param size - The size variant (defaults to "md" when undefined)
 * @param options - Pass `fluid: true` for FLUID_MENU_ITEM_HEIGHT, or `twoLine: true` for TWO_LINE_MENU_ITEM_HEIGHT
 * @returns The item height in pixels
 */
export declare function getMenuItemHeight(
  size?: "xs" | "sm" | "md" | "lg" | "xl",
  options?: { fluid?: boolean; twoLine?: boolean },
): number;

/**
 * Whether a listbox menu's options should be windowed.
 */
export declare function shouldVirtualizeMenu(options: {
  /** The consumer's own items, not the filtered subset. */
  items: ArrayLike<unknown>;
  virtualize: boolean | object | undefined;
}): boolean;
