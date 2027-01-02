// @ts-check
import { tick } from "svelte";
import { focusQuietly } from "./focus.js";
import { selectorTabbable } from "./trap-focus.js";

/**
 * @typedef {import("./focus-handoff.js").HandoffOptions} HandoffOptions
 * @typedef {import("./focus-handoff.js").HandoffInfo} HandoffInfo
 * @typedef {import("./focus-handoff.js").FocusHandoffOptions} FocusHandoffOptions
 *
 * @typedef {Object} Snapshot
 * @property {HTMLElement} item The item (a row, a tag) that holds focus.
 * @property {HTMLElement} focused The focused control inside `item`.
 * @property {Element[]} list The item and its siblings, in document order.
 * @property {number} index Where `item` sat in `list`.
 * @property {number} slot Which control of the item had focus: its position
 * among the item's tabbable descendants, or -1 for a control that is not
 * tabbable (a roving `tabindex="-1"`), or -2 when the item itself had focus.
 * @property {Snapshot | null} [outer] The same for the item around `item`.
 */

/** Whether nothing holds focus, as after the focused node left the page. */
function focusIsFree() {
  const active = document.activeElement;
  return (
    !active || active === document.body || active === document.documentElement
  );
}

/**
 * Whether `el` can take focus now: connected, not inert, disabled or hidden.
 * @param {Element} el
 */
function isUsable(el) {
  if (!el.isConnected || el.matches(":disabled") || el.closest("[inert]")) {
    return false;
  }
  // `checkVisibility` is missing in older engines and in jsdom, which has no
  // layout to ask.
  return (
    typeof el.checkVisibility !== "function" ||
    el.checkVisibility({
      visibilityProperty: true,
      // Older name of the same option (Chrome 105 to 120).
      checkVisibilityCSS: true,
    })
  );
}

/**
 * Whether `focused` lost focus, or is about to: a browser takes focus from a
 * hidden or disabled control only at the next frame.
 * @param {HTMLElement} focused
 */
function hasLostFocus(focused) {
  return (
    focusIsFree() || (document.activeElement === focused && !isUsable(focused))
  );
}

/**
 * @param {Element} item
 * @returns {HTMLElement[]}
 */
function tabbablesIn(item) {
  return /** @type {HTMLElement[]} */ (
    Array.from(item.querySelectorAll(selectorTabbable)).filter(isUsable)
  );
}

/**
 * @param {Element} item
 * @param {HandoffOptions["siblings"]} siblings
 * @returns {Element[]}
 */
function siblingsOf(item, siblings) {
  if (typeof siblings === "function") return Array.from(siblings());
  const parent = item.parentElement;
  if (!parent) return [item];
  const all = Array.from(parent.children);
  return typeof siblings === "string"
    ? all.filter((el) => el === item || el.matches(siblings))
    : all;
}

/**
 * @param {HTMLElement} item
 * @param {HTMLElement} focused
 * @param {HandoffOptions} options
 * @returns {Snapshot}
 */
function snapshot(item, focused, options) {
  const list = siblingsOf(item, options.siblings);
  const slot = focused === item ? -2 : tabbablesIn(item).indexOf(focused);
  return { item, focused, list, index: list.indexOf(item), slot };
}

/**
 * The control to focus inside an item: the one in the same
 * position as the control that was focused (the Delete button of the next
 * row for the Delete button of this one), unless `target` says otherwise.
 *
 * @param {Element} candidate
 * @param {Snapshot} snap
 * @param {HandoffOptions} options
 * @returns {HTMLElement | null}
 */
function targetIn(candidate, snap, options) {
  const { target } = options;
  if (typeof target === "function") {
    const found = target(candidate);
    return found && isUsable(found) ? found : null;
  }
  if (typeof target === "string") {
    const found = candidate.matches(target)
      ? candidate
      : candidate.querySelector(target);
    return found instanceof HTMLElement && isUsable(found) ? found : null;
  }
  if (!(candidate instanceof HTMLElement) || !isUsable(candidate)) return null;
  if (snap.slot === -2) return candidate;
  const tabbable = tabbablesIn(candidate);
  if (tabbable.length > 0) {
    return tabbable[Math.min(Math.max(snap.slot, 0), tabbable.length - 1)];
  }
  return candidate.matches(selectorTabbable) ? candidate : null;
}

/**
 * Give a non-interactive fallback (a heading, a list container) a way to
 * take focus without joining the tab order.
 * @param {HTMLElement} el
 */
function makeFocusable(el) {
  if (!el.hasAttribute("tabindex") && !el.matches(selectorTabbable)) {
    el.setAttribute("tabindex", "-1");
  }
}

/**
 * The closest control that can take focus: in the item itself, then in the
 * items after it, then in those before it.
 * @param {Snapshot} snap
 * @param {HandoffOptions} options
 * @returns {{ el: HTMLElement; reason: HandoffInfo["reason"] } | null}
 */
function closestIn(snap, options) {
  const { item, list, index } = snap;
  const order = [
    /** @type {const} */ (["same", item]),
    ...list.slice(index + 1).map((el) => /** @type {const} */ (["next", el])),
    ...list
      .slice(0, Math.max(index, 0))
      .reverse()
      .map((el) => /** @type {const} */ (["previous", el])),
  ];
  for (const [reason, candidate] of order) {
    const el = targetIn(candidate, snap, options);
    if (el) return { el, reason };
  }
  return null;
}

/**
 * @param {Snapshot} snap
 * @param {HandoffOptions} options
 * @param {HTMLElement | null | undefined} defaultFallback
 * @returns {boolean} Whether focus moved.
 */
function settle(snap, options, defaultFallback) {
  // Focus is somewhere real: the app moved it, or the item never lost it.
  // Either way it is not ours to take.
  if (!hasLostFocus(snap.focused)) return false;
  const { item, focused } = snap;

  /**
   * @param {HTMLElement} el
   * @param {HandoffInfo["reason"]} reason
   */
  const land = (el, reason) => {
    makeFocusable(el);
    focusQuietly(el);
    options.announce?.({ reason, target: el, removed: item });
    return document.activeElement === el;
  };

  // A keyed move or a re-created control: the same control, found again.
  const same = options.find?.();
  if (same && isUsable(same)) return land(same, "same");
  if (focused.isConnected && item.contains(focused) && isUsable(focused)) {
    return land(focused, "same");
  }

  const close = closestIn(snap, options);
  if (close) return land(close.el, close.reason);

  for (let outer = snap.outer; outer; outer = outer.outer) {
    const found = closestIn(outer, options);
    if (found) return land(found.el, "fallback");
  }

  const fallback =
    typeof options.fallback === "function"
      ? options.fallback()
      : options.fallback;
  const last = fallback ?? defaultFallback;
  if (last && isUsable(last)) return land(last, "fallback");
  return false;
}

/**
 * Call right before removing the element that holds focus. Returns a
 * `restore` function to call right after: it waits for the framework's
 * update, then moves focus to a neighbour, but only if focus was inside
 * `element` to begin with and nothing else has claimed it since.
 *
 * ```js
 * const restore = captureFocusTarget(row, { siblings: ".row", fallback: list });
 * rows = rows.filter((r) => r !== removed);
 * restore();
 * ```
 *
 * The order of preference is the control in its place if `element` is still
 * there, the same control in the next item, then in the previous one, then
 * `fallback`, then the parent of `element`. It waits
 * with `tick()`, not `afterUpdate`: Svelte 5 runs `afterUpdate` before it
 * patches an `{#if}` or a keyed `{#each}`, so a restore from there sees the
 * old node still in place.
 *
 * @param {HTMLElement | null | undefined} element The element about to be
 * removed or replaced, or to move in a keyed list.
 * @param {HandoffOptions} [options]
 * @returns {() => Promise<boolean>} Resolves to whether focus moved.
 */
export function captureFocusTarget(element, options = {}) {
  const none = () => Promise.resolve(false);
  if (typeof document === "undefined" || !element) return none;
  const focused = document.activeElement;
  if (!(focused instanceof HTMLElement) || !element.contains(focused)) {
    return none;
  }
  const snap = snapshot(element, focused, options);
  const parent = element.parentElement;
  return async () => {
    await tick();
    return settle(snap, options, parent);
  };
}

/**
 * Svelte action: keep focus when the focused control inside `container` is
 * removed, moved, hidden or disabled by the app. Watches the DOM, so it does
 * not matter which code did it or when the framework patched it.
 *
 * It only acts when focus was inside the container just before the change.
 * An item removed while focus is elsewhere is left alone.
 *
 * Content removed with the container itself (a closed panel) is not seen:
 * the container is already gone. Use `captureFocusTarget` for that.
 *
 * @param {HTMLElement} container
 * @param {FocusHandoffOptions} [options]
 * @returns {{ update: (options?: FocusHandoffOptions) => void; destroy: () => void }}
 */
export function focusHandoff(container, options = {}) {
  let opts = options;
  /** @type {Snapshot | null} */
  let state = null;

  /** @param {HTMLElement} node */
  function itemOf(node) {
    if (opts.items) {
      const item = node.closest(opts.items);
      return item instanceof HTMLElement &&
        container.contains(item) &&
        item !== container
        ? item
        : null;
    }
    /** @type {HTMLElement | null} */
    let current = node;
    while (current && current.parentElement !== container) {
      current = current.parentElement;
    }
    return current;
  }

  /** @param {FocusEvent} event */
  function onFocusIn(event) {
    const node = event.target;
    if (!(node instanceof HTMLElement) || opts.enabled === false) return;
    const item = itemOf(node);
    if (!item) {
      state = null;
      return;
    }
    state = snapshotFrom(item, node);
  }

  /**
   * @param {HTMLElement} item
   * @param {HTMLElement} node
   * @returns {Snapshot}
   */
  function snapshotFrom(item, node) {
    const around =
      opts.items && item.parentElement ? itemOf(item.parentElement) : null;
    return {
      ...snapshot(item, node, {
        ...opts,
        siblings: opts.items ?? opts.siblings,
      }),
      outer: around && snapshotFrom(around, node),
    };
  }

  function mend() {
    const s = state;
    if (!s || opts.enabled === false || !hasLostFocus(s.focused)) return;
    state = null;
    settle(s, opts, container);
  }

  /** @param {FocusEvent} event */
  function onFocusOut(event) {
    const to = event.relatedTarget;
    if (to instanceof Node) {
      // The next control reports its own `focusin`. Until then nothing has
      // focus, and a change in between must not take it back.
      state = null;
      return;
    }
    // Focus fell to nothing: the node was removed, or the user clicked away,
    // or the window lost focus. Only a node that is still focused when the
    // dust settles is the window case. A node that is gone is a removal and
    // keeps its state for the observer. A node that a transition or a style
    // the observer doesn't see has hidden is handed off here. Any other node
    // still in the page that no longer holds focus is a blur, and ends the
    // hand-off.
    queueMicrotask(() => {
      const s = state;
      if (s?.focused.isConnected && document.activeElement !== s.focused) {
        if (isUsable(s.focused)) state = null;
        else mend();
      }
    });
  }

  // A removed control keeps its state. The app can move focus out of the
  // container itself, which then shows up in no event here.
  /** @param {FocusEvent} event */
  function onFocusAnywhere(event) {
    if (event.target instanceof Node && !container.contains(event.target)) {
      state = null;
    }
  }

  const observer = new MutationObserver((records) => {
    const focused = state?.focused;
    if (!focused) return;
    // A control that is still there and usable was moved, or the user is
    // leaving it.
    if (
      !isUsable(focused) ||
      records.some(({ removedNodes }) =>
        Array.from(removedNodes).some((node) => node.contains(focused)),
      )
    ) {
      mend();
    }
  });

  container.addEventListener("focusin", onFocusIn);
  container.addEventListener("focusout", onFocusOut);
  document.addEventListener("focusin", onFocusAnywhere, true);
  observer.observe(container, {
    childList: true,
    subtree: opts.subtree !== false,
    attributeFilter: ["class", "disabled", "hidden", "inert"],
  });

  return {
    update(next = {}) {
      opts = next;
    },
    destroy() {
      observer.disconnect();
      container.removeEventListener("focusin", onFocusIn);
      container.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("focusin", onFocusAnywhere, true);
      state = null;
    },
  };
}
