/** Svelte action for arrow-key roving focus. */

/**
 * `"grid"` moves Left and Right through the items in order, and Up and Down
 * to the nearest item in the row above or below, by layout. It measures
 * the items, so `getItems` must return elements.
 *
 * `"nested"` moves in two steps, for things with items at them, such as the
 * comments on each chart: Up, Down, Home and End go to the first item of a
 * group, and Left and Right go through the group. See `groupOf`.
 */
export type RovingFocusOrientation =
  "horizontal" | "vertical" | "both" | "grid" | "nested";

/**
 * `T` is what `getItems` returns: elements by default, or a component's
 * own registry entries, read only through `isDisabled` and the index.
 * `focusOnMove`, `itemsOnly` and `manageTabindex` call `focus` and `contains` on the items,
 * so they need elements.
 */
export type RovingFocusOptions<T = HTMLElement> = {
  /** Items inside `node`. Also filters which keydown events count. */
  selector: string;
  /** Item list in tab order. Default: `node.querySelectorAll(selector)`. */
  getItems?: () => readonly T[];
  /** @default "horizontal" */
  orientation?: RovingFocusOrientation;
  /**
   * The group an item belongs to, compared by identity. The first item of a
   * group is the thing that the others are at. By default each item is a
   * group of its own.
   */
  groupOf?: (item: T) => unknown;
  /** Wrap at the ends. @default true */
  wrap?: boolean;
  /** @default false */
  skipDisabled?: boolean;
  /** @default true */
  home?: boolean;
  /** @default true */
  end?: boolean;
  /** @default el => el.disabled || aria-disabled */
  isDisabled?: (item: T) => boolean;
  onMove?: (index: number, event: KeyboardEvent) => void;
  /** Call `.focus()` on the new item. @default manageTabindex */
  focusOnMove?: boolean;
  /** Ignore keydown from elements outside `getItems()`, such as matching controls in a nested popover. @default false */
  itemsOnly?: boolean;
  /** Read on each horizontal arrow key. When it returns `true`, ArrowLeft moves to the next item and ArrowRight to the previous one. By default `"nested"` follows the direction of `node`, and the others never swap. */
  rtl?: () => boolean;
} & (
  | {
      /**
       * Give one item `tabindex="0"` and the others `"-1"`, also after items
       * come and go. When the item with focus is removed, the focus goes to
       * the first item of its group, or of the nearest group before it.
       * @default false
       */
      manageTabindex: true;
      /** Read once, for the first tab stop. @default () => 0 */
      getActiveIndex?: () => number;
    }
  | {
      manageTabindex?: false;
      /** Index to move from. */
      getActiveIndex: () => number;
    }
);

/**
 * Arrow/Home/End keydown on `node` calls `onMove` with the next index. With
 * `"nested"` or `manageTabindex`, those keys don't scroll the page, and keys
 * that an item used already, or that go to a field in it, are left alone.
 */
export function rovingFocus<T = HTMLElement>(
  node: HTMLElement,
  options: RovingFocusOptions<T>,
): {
  update: (options: RovingFocusOptions<T>) => void;
  destroy: () => void;
};
