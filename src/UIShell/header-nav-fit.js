// @ts-check
import { returnFocus } from "../utils/focus.js";
import { observeResize } from "../utils/shared-observer.js";

/** @typedef {import("./header-nav-fit.js").HeaderNavOverflowLink} OverflowLink */

const CURRENT = "[aria-current]:not([aria-current='false'])";

/** @param {HTMLElement} list */
function findMore(list) {
  return list.querySelector("[data-more]")?.parentElement;
}

/**
 * @param {Element} item
 * @returns {OverflowLink[]}
 */
function readLinks(item) {
  return Array.from(item.querySelectorAll("a"), (node) => {
    const counts = node.querySelectorAll(
      ".bx--header__menu-item-count, .bx--header__menu-item-badge",
    );
    const count = Array.from(counts, (item) => item.textContent?.trim())
      .filter(Boolean)
      .join(" ");
    return {
      node,
      href: node.getAttribute("href") ?? undefined,
      target: node.getAttribute("target") ?? undefined,
      text: node.firstElementChild?.textContent?.trim() ?? "",
      label: node.getAttribute("aria-label") ?? undefined,
      count: count || undefined,
    };
  });
}

/**
 * Svelte action for the list of a `HeaderNav` in a `SubHeader`. It hides the
 * items that don't fit, from the end, and hands their links to `onOverflow`.
 * The last child is the "More" menu, which shows while any item is hidden.
 * The item of the current page never hides. A list that scrolls sideways
 * shows them all, and the current one scrolls into view.
 *
 * @param {HTMLUListElement} list
 * @param {(links: OverflowLink[]) => void} onOverflow
 * @returns {{ destroy: () => void }}
 */
export function headerNavFit(list, onOverflow) {
  const nav = /** @type {HTMLElement} */ (list.parentElement);
  /** @type {Element | null} */
  let shownCurrent = null;

  function fit() {
    const more = findMore(list);
    if (!more) return;
    const items = /** @type {HTMLElement[]} */ (
      Array.from(list.children).filter((item) => item !== more)
    );
    const { activeElement } = document;
    const hadFocus =
      activeElement !== null &&
      list.contains(activeElement) &&
      activeElement.getClientRects().length > 0;

    for (const item of items) item.hidden = false;
    more.hidden = false;

    const { overflowX, paddingInlineStart, paddingInlineEnd } =
      getComputedStyle(nav);
    const current = items.find((item) => item.querySelector(CURRENT));
    const scrolls = overflowX === "auto" || overflowX === "scroll";
    /** @type {HTMLElement[]} */
    const overflow = [];
    if (scrolls) {
      if (current && current !== shownCurrent) {
        const box = current.getBoundingClientRect();
        const room = nav.getBoundingClientRect();
        nav.scrollLeft +=
          box.left + box.width / 2 - (room.left + room.width / 2);
      }
    } else {
      const room =
        nav.clientWidth -
        Number.parseFloat(paddingInlineStart) -
        Number.parseFloat(paddingInlineEnd);
      const widths = items.map((item) => item.offsetWidth);
      let total = widths.reduce((sum, width) => sum + width, 0);
      if (total > room) {
        total += more.offsetWidth;
        for (let index = items.length - 1; index >= 0; index--) {
          if (total <= room) break;
          if (items[index] === current) continue;
          overflow.unshift(items[index]);
          total -= widths[index];
        }
      }
    }
    shownCurrent = current ?? null;

    for (const item of overflow) item.hidden = true;
    more.hidden = overflow.length === 0;
    onOverflow(overflow.flatMap(readLinks));

    if (hadFocus && activeElement.getClientRects().length === 0) {
      const target = more.hidden ? (current ?? items[0]) : more;
      returnFocus(
        /** @type {HTMLElement | null | undefined} */ (
          target?.querySelector("a, button")
        ),
        list,
      );
    }
  }

  let queued = false;
  function queueFit() {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (list.isConnected) fit();
    });
  }

  const stopResize = observeResize(nav, queueFit);
  // Not the `hidden` that `fit` itself sets, nor the links of the "More" menu.
  const mutations = new MutationObserver((records) => {
    const more = findMore(list);
    if (records.some(({ target }) => !more?.contains(target))) queueFit();
  });
  mutations.observe(list, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ["aria-current", "aria-label", "href", "target"],
  });
  queueFit();

  return {
    destroy() {
      stopResize();
      mutations.disconnect();
    },
  };
}
