// @ts-check
import { tick } from "svelte";
import { focusIsFree, focusQuietly } from "../utils/focus.js";

/** @type {typeof import("./comment-focus.js").createCommentFocus} */
export function createCommentFocus(getRoot, getFallback) {
  /**
   * The comment for which "Delete" was pressed, and those after it.
   * @type {{ key: string; next: string[] } | null}
   */
  let deleting = null;

  /** @param {string | number | undefined} id */
  function itemOf(id) {
    for (const item of getRoot()?.querySelectorAll("[data-comment]") ?? []) {
      if (item instanceof HTMLElement && item.dataset.comment === String(id))
        return item;
    }
  }

  function lastItem() {
    const item = [...(getRoot()?.querySelectorAll("[data-comment]") ?? [])].at(
      -1,
    );
    return item instanceof HTMLElement ? item : undefined;
  }

  /** @param {string} key */
  function menuOf(key) {
    const button = itemOf(key)?.querySelector(".bx--overflow-menu");
    return button instanceof HTMLElement ? button : undefined;
  }

  /** @param {HTMLElement | undefined} item */
  function focusItem(item) {
    if (!item) return;
    item.tabIndex = -1;
    item.addEventListener("blur", () => item.removeAttribute("tabindex"), {
      once: true,
    });
    focusQuietly(item);
  }

  /**
   * What is left at the place of the control that had the focus: the field or
   * the menu of its comment, or the next one's menu after a comment that is
   * gone.
   *
   * @param {string} key
   * @param {ReadonlyArray<string>} next
   */
  function focusNear(key, next) {
    const item = itemOf(key);
    if (item && !item.classList.contains("bx--comment--deleted")) {
      const control = item.querySelector("textarea") ?? menuOf(key);
      if (control) focusQuietly(control);
      else focusItem(item);
      return;
    }
    const target = next.map(menuOf).find(Boolean) ?? getFallback();
    if (target) focusQuietly(target);
    else focusItem(lastItem());
  }

  /** @param {Element | undefined} item */
  function keysAfter(item) {
    const keys = [];
    let sibling = item?.nextElementSibling;
    while (sibling) {
      if (sibling instanceof HTMLElement && sibling.dataset.comment)
        keys.push(sibling.dataset.comment);
      sibling = sibling.nextElementSibling;
    }
    return keys;
  }

  return {
    itemOf,
    focusItem,
    willDelete(id) {
      deleting = { key: String(id), next: keysAfter(itemOf(id)) };
    },
    keep(comments) {
      const root = getRoot();
      if (!root) return;
      const isGone =
        deleting !== null &&
        !comments.some(
          ({ id, deleted }) => String(id) === deleting?.key && !deleted,
        );
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && root.contains(focused)) {
        const item = focused.closest("[data-comment]");
        const key =
          item instanceof HTMLElement ? (item.dataset.comment ?? "") : "";
        const next = item ? keysAfter(item) : [];
        tick().then(() => {
          if (!focused.isConnected && focusIsFree(null)) focusNear(key, next);
        });
      } else if (deleting && isGone) {
        // The page asked in a dialog, which has the focus until it is closed.
        const { key, next } = deleting;
        tick().then(() => {
          if (focusIsFree(null)) focusNear(key, next);
        });
      }
      if (isGone) deleting = null;
    },
  };
}
