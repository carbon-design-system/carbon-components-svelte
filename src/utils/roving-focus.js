// @ts-check

import { adjacentRowIndex } from "./adjacent-row-index.js";
import { clampIndex } from "./clamp-index.js";
import { hasModifierKey } from "./has-modifier-key.js";
import { resolveLayoutDirection } from "./inline-direction.js";
import { moveIndex, nextEnabledIndex } from "./move-index.js";
import { createTabStop } from "./tab-stop.js";

/**
 * @typedef {"horizontal" | "vertical" | "both" | "grid" | "nested"} RovingFocusOrientation
 */

/**
 * @typedef {Object} RovingFocusOptions
 * @property {string} selector - Items inside `node`. Also filters which keydown events count.
 * @property {() => HTMLElement[]} [getItems] - Item list in tab order. Default: `node.querySelectorAll(selector)`.
 * @property {RovingFocusOrientation} [orientation] - "horizontal" = Left/Right, "vertical" = Up/Down, "both" = all four, "grid" = Left/Right through the items and Up/Down to the nearest item in the row above or below, by layout, "nested" = Up/Down to the first item of a group and Left/Right within it. Default "horizontal".
 * @property {(item: HTMLElement) => unknown} [groupOf] - The group of an item. Default: each item is its own.
 * @property {boolean} [manageTabindex] - Keep one item in the tab order, and the focus in the list when its item is removed. Default `false`.
 * @property {boolean} [wrap] - Wrap at the ends. Default `true`; `false` clamps.
 * @property {boolean} [skipDisabled] - Skip disabled items. Default `false`.
 * @property {boolean} [home] - Home jumps to the first item. Default `true`.
 * @property {boolean} [end] - End jumps to the last item. Default `true`.
 * @property {(item: HTMLElement) => boolean} [isDisabled] - Default: `disabled` or `aria-disabled="true"`.
 * @property {() => number} [getActiveIndex] - Index to move from. With `manageTabindex`, only the first tab stop.
 * @property {(index: number, event: KeyboardEvent) => void} [onMove] - New index after a navigation key.
 * @property {boolean} [focusOnMove] - Call `.focus()` on the new item. Default: `manageTabindex`.
 * @property {boolean} [itemsOnly] - Ignore keydown from elements outside `getItems()`, such as matching controls in a nested popover. Default `false`.
 * @property {() => boolean} [rtl] - Read on each horizontal arrow key. When it returns `true`, ArrowLeft moves to the next item and ArrowRight to the previous one. Default: never, or by the direction of `node` when "nested".
 */

/**
 * Svelte action for arrow-key roving focus inside `node`.
 * Listens for keydown on matching items and on `node` when the list holds focus.
 * Calls `onMove(index, event)`. Index math uses moveIndex, clampIndex, and
 * nextEnabledIndex. Only Home/End without Alt, Ctrl or Meta call
 * `preventDefault`, except when "nested" or with `manageTabindex`: then the
 * arrow keys do too, and keys that an item used already are left alone.
 *
 * @param {HTMLElement} node
 * @param {RovingFocusOptions} options
 */
export function rovingFocus(node, options) {
  let currentOptions = options;

  /** @param {HTMLElement} node */
  function defaultIsDisabled(node) {
    return (
      node.hasAttribute("disabled") ||
      node.getAttribute("aria-disabled") === "true"
    );
  }

  function getItems() {
    if (currentOptions.getItems) return currentOptions.getItems();
    return /** @type {HTMLElement[]} */ (
      Array.from(node.querySelectorAll(currentOptions.selector))
    );
  }

  /** @param {HTMLElement} item */
  function isSkipped(item) {
    const isDisabled = currentOptions.isDisabled ?? defaultIsDisabled;
    return Boolean(currentOptions.skipDisabled) && isDisabled(item);
  }

  /** @param {HTMLElement} item */
  function groupOf(item) {
    return currentOptions.groupOf ? currentOptions.groupOf(item) : item;
  }

  function getActiveIndex() {
    return tabStop?.getIndex() ?? currentOptions.getActiveIndex?.() ?? 0;
  }

  /** @type {ReturnType<typeof createTabStop> | undefined} */
  let tabStop;

  function manageTabStop() {
    if (!currentOptions.manageTabindex) {
      tabStop?.destroy();
      tabStop = undefined;
    } else if (tabStop) {
      tabStop.sync();
    } else {
      tabStop = createTabStop(node, {
        getItems,
        groupOf,
        isSkipped,
        getStart: () => currentOptions.getActiveIndex?.() ?? 0,
      });
    }
  }

  /**
   * @param {HTMLElement[]} items
   * @param {number} direction
   */
  function moveBy(items, direction) {
    const index = getActiveIndex();
    if (currentOptions.skipDisabled) {
      const isDisabled = currentOptions.isDisabled ?? defaultIsDisabled;
      return nextEnabledIndex({
        items,
        index,
        step: direction,
        isDisabled,
        wrap: currentOptions.wrap !== false,
      });
    }
    return currentOptions.wrap === false
      ? clampIndex(index, direction, items.length)
      : moveIndex(index, direction, items.length);
  }

  /**
   * @param {HTMLElement[]} items
   * @param {1 | -1} direction - 1 for the first item, -1 for the last.
   */
  function edge(items, direction) {
    if (!currentOptions.skipDisabled) {
      return direction === 1 ? 0 : items.length - 1;
    }
    const isDisabled = currentOptions.isDisabled ?? defaultIsDisabled;
    return nextEnabledIndex({ items, index: -1, step: direction, isDisabled });
  }

  /**
   * The nearest item in the row below or above, measured on the keypress.
   * @param {HTMLElement[]} items
   * @param {1 | -1} step
   */
  function rowIndex(items, step) {
    const isDisabled = currentOptions.isDisabled ?? defaultIsDisabled;
    return adjacentRowIndex(
      items.length,
      getActiveIndex(),
      step,
      (i) => items[i].getBoundingClientRect(),
      currentOptions.skipDisabled ? (i) => isDisabled(items[i]) : undefined,
    );
  }

  /**
   * Up, Down, Home and End go to the first item of a group, and Left and
   * Right stay in the group. -1 for another key.
   * @param {HTMLElement[]} items
   * @param {string} key
   * @param {string} forward
   */
  function nestedIndex(items, key, forward) {
    /** @type {Map<unknown, number[]>} */
    const groups = new Map();
    items.forEach((item, i) => {
      if (isSkipped(item)) return;
      const group = groupOf(item);
      const members = groups.get(group);
      if (members) members.push(i);
      else groups.set(group, [i]);
    });
    const list = [...groups.values()];
    if (key === "Home" && currentOptions.home !== false) {
      return list[0]?.[0] ?? -1;
    }
    if (key === "End" && currentOptions.end !== false) {
      return list.at(-1)?.[0] ?? -1;
    }

    const step = currentOptions.wrap === false ? clampIndex : moveIndex;
    const active = getActiveIndex();
    const at = [...groups.keys()].indexOf(groupOf(items[active]));
    if (key === "ArrowDown" || key === "ArrowUp") {
      const next = step(at, key === "ArrowDown" ? 1 : -1, list.length);
      return list[next]?.[0] ?? -1;
    }
    if (key !== "ArrowLeft" && key !== "ArrowRight") return -1;
    const members = list[at] ?? [];
    const next = step(
      members.indexOf(active),
      key === forward ? 1 : -1,
      members.length,
    );
    return members[next] ?? -1;
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    // Item keydown, or keydown on `node` when the list itself is focused.
    if (target !== node && !target.closest(currentOptions.selector)) return;

    const orientation = currentOptions.orientation ?? "horizontal";
    const grid = orientation === "grid";
    const nested = orientation === "nested";
    const ownsArrows = nested || currentOptions.manageTabindex;
    const horizontal =
      orientation === "horizontal" || orientation === "both" || grid || nested;
    const vertical = orientation === "vertical" || orientation === "both";

    const items = getItems();
    if (items.length === 0) return;
    if (
      currentOptions.itemsOnly &&
      target !== node &&
      !items.some((item) => item.contains(target))
    ) {
      return;
    }

    // A text field in an item keeps its keys, and so does an item that moves.
    if (
      ownsArrows &&
      (event.defaultPrevented ||
        hasModifierKey(event) ||
        (target !== node &&
          !items.includes(/** @type {HTMLElement} */ (target))))
    ) {
      return;
    }

    const inline =
      horizontal && (event.key === "ArrowLeft" || event.key === "ArrowRight");
    // Read when the key arrives: nothing reports a `dir` change.
    const rtl =
      inline &&
      (currentOptions.rtl?.() ??
        (nested && resolveLayoutDirection(undefined, node) === "rtl"));
    const forward = rtl ? "ArrowLeft" : "ArrowRight";

    let index = -1;
    if (nested) {
      index = nestedIndex(items, event.key, forward);
    } else if (grid && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      index = rowIndex(items, event.key === "ArrowDown" ? 1 : -1);
    } else if (
      (inline && event.key === forward) ||
      (vertical && event.key === "ArrowDown")
    ) {
      index = moveBy(items, 1);
    } else if (inline || (vertical && event.key === "ArrowUp")) {
      index = moveBy(items, -1);
    } else if (hasModifierKey(event)) {
      // Leave Ctrl/Cmd+Home/End (scroll to the top or bottom) to the browser.
      return;
    } else if (currentOptions.home !== false && event.key === "Home") {
      event.preventDefault();
      index = edge(items, 1);
    } else if (currentOptions.end !== false && event.key === "End") {
      event.preventDefault();
      index = edge(items, -1);
    } else {
      return;
    }

    if (index < 0) return;
    if (ownsArrows) event.preventDefault();
    currentOptions.onMove?.(index, event);
    tabStop?.set(items[index]);
    if (currentOptions.focusOnMove ?? currentOptions.manageTabindex) {
      items[index]?.focus();
    }
  }

  node.addEventListener("keydown", handleKeydown);
  manageTabStop();

  return {
    /** @param {RovingFocusOptions} update */
    update(update) {
      currentOptions = update;
      manageTabStop();
    },
    destroy() {
      tabStop?.destroy();
      node.removeEventListener("keydown", handleKeydown);
    },
  };
}
