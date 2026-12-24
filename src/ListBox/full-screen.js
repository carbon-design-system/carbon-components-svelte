// @ts-check
import { tick } from "svelte";
import {
  acquireBodyScrollLock,
  releaseBodyScrollLock,
} from "../utils/body-scroll-lock.js";
import { trapFocus } from "../utils/trap-focus.js";

/** Below Carbon's `md` breakpoint, and used with a finger. */
const PHONE = "(max-width: 41.98rem) and (pointer: coarse)";

/** The title and the search field above the options, in pixels. */
export const SHEET_TOP_HEIGHT = 96;

/** Marks the history entry that the back button takes away. */
const HISTORY_KEY = "ccs:list-box";

/** @returns {boolean} */
export function isPhone() {
  return typeof window !== "undefined" && !!window.matchMedia?.(PHONE).matches;
}

/**
 * Call `callback` now and whenever the window becomes a phone's or stops
 * being one.
 * @param {(phone: boolean) => void} callback
 * @returns {() => void}
 */
export function watchPhone(callback) {
  const query = window.matchMedia?.(PHONE);
  callback(!!query?.matches);
  const handle = () => callback(query.matches);
  query?.addEventListener?.("change", handle);
  return () => query?.removeEventListener?.("change", handle);
}

/**
 * Call `close` for the phone's back button or gesture, in place of leaving
 * the page.
 * @param {() => void} close
 * @returns {() => void} Stops listening.
 */
function onBack(close) {
  const { CloseWatcher } = /** @type {any} */ (window);
  if (CloseWatcher) {
    const watcher = new CloseWatcher();
    watcher.onclose = close;
    return () => watcher.destroy();
  }

  history.pushState({ ...history.state, [HISTORY_KEY]: true }, "");
  let isBack = false;
  const handlePopState = () => {
    isBack = true;
    close();
  };
  window.addEventListener("popstate", handlePopState);
  return () => {
    window.removeEventListener("popstate", handlePopState);
    // Not after a navigation, whose entry is on top of this one.
    if (!isBack && history.state?.[HISTORY_KEY]) history.back();
  };
}

/**
 * Svelte action for the root of a list box: while `enabled`, it is a modal
 * dialog over the whole screen, above the on-screen keyboard.
 * @param {HTMLElement} node
 * @param {import("./full-screen.js").FullScreenParams} initial
 */
export function fullScreen(node, initial) {
  let params = initial;
  /** @type {null | (() => void)} */
  let stop = null;

  function fit() {
    const { height, offsetTop } = /** @type {VisualViewport} */ (
      window.visualViewport
    );
    node.style.setProperty("--ccs-sheet-height", `${height}px`);
    node.style.setProperty("--ccs-sheet-top", `${offsetTop}px`);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key === "Tab") {
      trapFocus({ container: node, event });
      event.stopPropagation();
    } else if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      params.onClose();
    }
  }

  function start() {
    const label = node.querySelector("label")?.textContent?.trim();
    const attributes = {
      role: "dialog",
      "aria-modal": "true",
      tabindex: "-1",
      // The top layer, so that no box around the field can cut it off.
      ...("showPopover" in node && { popover: "manual" }),
      ...(label && { "aria-label": label }),
    };
    for (const [name, value] of Object.entries(attributes)) {
      node.setAttribute(name, value);
    }
    node.showPopover?.();
    acquireBodyScrollLock();
    node.addEventListener("keydown", handleKeydown, true);

    const viewport = window.visualViewport;
    if (viewport) {
      fit();
      viewport.addEventListener("resize", fit);
      viewport.addEventListener("scroll", fit);
    }
    const stopBack = onBack(() => params.onClose());

    // Off the search field, so that the keyboard opens with a press on it.
    if (!params.keepFocus) node.focus({ preventScroll: true });

    stop = () => {
      stop = null;
      const hadFocus = node.contains(document.activeElement);
      stopBack();
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      node.removeEventListener("keydown", handleKeydown, true);
      releaseBodyScrollLock();
      node.hidePopover?.();
      for (const name of Object.keys(attributes)) node.removeAttribute(name);
      node.style.removeProperty("--ccs-sheet-height");
      node.style.removeProperty("--ccs-sheet-top");
      // After the owner has put the selected name back in the field, which it
      // leaves alone while the field has focus.
      if (hadFocus) {
        tick().then(() =>
          params.getFocusTarget()?.focus({ preventScroll: true }),
        );
      }
    };
  }

  if (params.enabled) start();

  return {
    /** @param {import("./full-screen.js").FullScreenParams} next */
    update(next) {
      params = next;
      if (next.enabled && !stop) start();
      else if (!next.enabled) stop?.();
    },
    destroy() {
      stop?.();
    },
  };
}
