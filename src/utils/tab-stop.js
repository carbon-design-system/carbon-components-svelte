// @ts-check

/**
 * Keep one item of `node` in the tab order, also while items come and go.
 * When the item with focus is removed, the focus goes to the first item of
 * its group, or of the nearest group before it.
 *
 * @param {HTMLElement} node
 * @param {object} options
 * @param {() => HTMLElement[]} options.getItems
 * @param {(item: HTMLElement) => unknown} options.groupOf
 * @param {(item: HTMLElement) => boolean} options.isSkipped - Items that can't be the tab stop.
 * @param {() => number} options.getStart - Index of the first tab stop.
 */
export function createTabStop(
  node,
  { getItems, groupOf, isSkipped, getStart },
) {
  const doc = node.ownerDocument;

  /** @type {HTMLElement | undefined} */
  let current;
  /** Groups in order, as of the last sync. @type {unknown[]} */
  let groups = [];
  /** The element with focus in an item. @type {Element | null} */
  let focused = null;

  /**
   * @param {HTMLElement} lost
   * @param {HTMLElement[]} items
   */
  function nearest(lost, items) {
    const group = groupOf(lost);
    const before = groups.slice(0, Math.max(groups.indexOf(group), 0));
    for (const candidate of [group, ...before.reverse()]) {
      const item = items.find((item) => groupOf(item) === candidate);
      if (item) return item;
    }
    return items[0];
  }

  function sync() {
    const items = getItems();
    const stops = items.filter((item) => !isSkipped(item));
    if (!current) {
      const start = items[getStart()];
      current = stops.includes(start) ? start : stops[0];
    } else if (!stops.includes(current)) {
      current = nearest(current, stops);
    }
    groups = [...new Set(items.map(groupOf))];
    for (const item of items) {
      const tabindex = item === current ? "0" : "-1";
      if (item.getAttribute("tabindex") !== tabindex) {
        item.setAttribute("tabindex", tabindex);
      }
    }
  }

  /** @param {HTMLElement} item */
  function set(item) {
    current = item;
    sync();
  }

  /** @param {FocusEvent} event */
  function handleFocusin(event) {
    const target = /** @type {Element} */ (event.target);
    // The innermost one, since an item can lie in another.
    const item = [...getItems()]
      .reverse()
      .find((item) => item.contains(target));
    focused = item ? target : null;
    if (item && !isSkipped(item)) set(item);
  }

  function handleFocusout() {
    // Chrome sends this when the element is removed, before the observer runs.
    const left = focused;
    setTimeout(() => {
      if (focused === left && doc.activeElement !== left) focused = null;
    });
  }

  const observer = new MutationObserver((records) => {
    sync();
    if (!focused || doc.activeElement !== doc.body) return;
    const removed = records.some(({ removedNodes }) =>
      Array.from(removedNodes).some((removed) => removed.contains(focused)),
    );
    if (!removed) return;
    // A keyed `{#each}` that moves an element drops its focus too.
    const next = node.contains(focused) ? focused : current;
    /** @type {HTMLElement | undefined} */ (next)?.focus({
      preventScroll: true,
    });
  });

  sync();
  observer.observe(node, {
    childList: true,
    subtree: true,
    attributeFilter: ["disabled", "aria-disabled"],
  });
  node.addEventListener("focusin", handleFocusin);
  node.addEventListener("focusout", handleFocusout);

  return {
    sync,
    set,
    getIndex: () => (current ? getItems().indexOf(current) : -1),
    destroy() {
      observer.disconnect();
      node.removeEventListener("focusin", handleFocusin);
      node.removeEventListener("focusout", handleFocusout);
    },
  };
}
