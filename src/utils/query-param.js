// @ts-check
import { writable } from "svelte/store";

/**
 * @template T
 * @typedef {Object} QueryParamOptions
 * @property {T} defaultValue Value used when the parameter is missing or
 *   invalid. Setting the store to this value removes the parameter.
 * @property {(raw: string) => T | undefined} [parse] Convert the raw
 *   parameter; return `undefined` to reject it. Defaults to coercing by the
 *   type of `defaultValue` (string, number, or boolean).
 * @property {(value: T) => string} [serialize] Convert a value to the
 *   parameter string. Defaults to `String`. Not called with `null` or
 *   `undefined` when that is the default.
 * @property {(href: string) => void} [replace] Write the new URL. Defaults
 *   to `history.replaceState`; pass a router's navigation API instead.
 * @property {boolean} [addHistory] Leaving `defaultValue` adds a history
 *   entry, and setting it again goes back to the entry before.
 * @property {(href: string) => void} [push] Add an entry with the new URL.
 *   Defaults to `history.pushState`.
 */

/**
 * @param {string} raw
 * @param {unknown} defaultValue
 */
function parseAsDefault(raw, defaultValue) {
  if (typeof defaultValue === "number") {
    const value = Number(raw);
    return raw.trim() !== "" && Number.isFinite(value) ? value : undefined;
  }
  if (typeof defaultValue === "boolean") {
    if (raw === "true") return true;
    if (raw === "false") return false;
    return undefined;
  }
  return raw;
}

// Holds, by parameter, the URL of the entry before the one a store added.
const ADDED = "carbonQueryParams";

/** @returns {Record<string, string>} */
const addedParams = () => history.state?.[ADDED] ?? {};

/**
 * The page's URL without a parameter.
 * @param {string} key
 */
function hrefWithout(key) {
  const url = new URL(window.location.href);
  url.searchParams.delete(key);
  return url.href;
}

/**
 * @param {string} key
 * @param {string} href
 */
function pushHistory(key, href) {
  const before = hrefWithout(key);
  const state = {
    ...history.state,
    [ADDED]: { ...addedParams(), [key]: before },
  };
  try {
    history.pushState(state, "", href);
  } catch {
    // Some embedding contexts (a sandboxed iframe) block history updates.
  }
}

// `history.back()` ends in a later task. A write until then would go to the
// entry that is left, so it waits here.
/** @type {Map<string, () => void> | null} */
let waitingWrites = null;

/** @type {(() => void) | null} */
let finishStepBack = null;

/** @param {string} href - The URL to end at */
function stepBack(href) {
  waitingWrites = new Map();
  let ended = false;
  /** @type {(() => void) | undefined} */
  let releaseScroll;
  const finish = () => {
    window.removeEventListener("popstate", finish);
    finishStepBack = null;
    if (window.location.href !== href) replaceHistory(href);
    releaseScroll = keepScroll();
    requestAnimationFrame(() => requestAnimationFrame(end));
  };
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timeout);
    releaseScroll?.();
    const writes = waitingWrites ?? [];
    waitingWrites = null;
    for (const write of writes.values()) write();
  };
  finishStepBack = finish;
  // Without an answer from the browser, or a frame in a hidden tab, writes
  // would wait forever.
  const timeout = setTimeout(() => {
    if (finishStepBack === finish) finish();
    end();
  }, 1000);
  window.addEventListener("popstate", finish);
  history.back();
}

/**
 * The browser scrolls to where the page was when the older entry was left.
 * Safari obeys `scrollRestoration` here. Chrome has read it by then and
 * scrolls right after `popstate`, so scroll back before it paints. An entry
 * added before that would leave the older one with the wrong position.
 */
function keepScroll() {
  const { scrollX: left, scrollY: top } = window;
  const { scrollRestoration } = history;
  history.scrollRestoration = "manual";
  requestAnimationFrame(() => {
    window.scrollTo({ left, top, behavior: "instant" });
  });
  return () => {
    history.scrollRestoration = scrollRestoration;
  };
}

let warned = false;

/** @param {string} href */
function replaceHistory(href) {
  try {
    history.replaceState(history.state, "", href);
  } catch {
    // Some embedding contexts (a sandboxed iframe) block history updates.
  }
}

/**
 * A writable store mirrored to a URL query parameter. The initial value is
 * read from the URL; each `set` replaces the current history entry, so a
 * reload or shared link restores it without adding history entries.
 * Back/forward navigation re-reads the parameter while subscribed.
 * With `addHistory`, the browser's Back returns to the default value.
 *
 * Create it inside a component, not at module scope, so server-rendered
 * requests don't share one store.
 *
 * @template T
 * @param {string} key
 * @param {QueryParamOptions<T>} options
 * @returns {import("svelte/store").Writable<T>}
 */
export function queryParam(key, options) {
  const {
    defaultValue,
    parse,
    serialize = String,
    replace = replaceHistory,
    addHistory = false,
    push,
  } = options;
  if (addHistory && options.replace && !push && !warned) {
    warned = true;
    console.warn(
      "[queryParam] `addHistory` with a custom `replace` also needs `push`, or the router doesn't know the new history entry.",
    );
  }

  /** @returns {T} */
  function read() {
    if (typeof window === "undefined") return defaultValue;
    const raw = new URL(window.location.href).searchParams.get(key);
    if (raw === null) return defaultValue;
    const value = parse
      ? parse(raw)
      : /** @type {T | undefined} */ (parseAsDefault(raw, defaultValue));
    return value === undefined ? defaultValue : value;
  }

  /**
   * The parameter for a value, or `null` for the default.
   * @param {T} value
   */
  function toRaw(value) {
    if (defaultValue == null) return value == null ? null : serialize(value);
    const raw = serialize(value);
    // Compare serialized so a new-but-equal array or object also clears.
    return raw === serialize(defaultValue) ? null : raw;
  }

  /** @param {T} value */
  function write(value) {
    if (typeof window === "undefined") return;
    if (waitingWrites) {
      waitingWrites.set(key, () => write(value));
      return;
    }
    const url = new URL(window.location.href);
    const wasDefault = !url.searchParams.has(key);
    const raw = toRaw(value);
    if (raw === null) {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, raw);
    }
    if (url.href === window.location.href) return;
    if (addHistory && wasDefault) {
      if (push) push(url.href);
      else pushHistory(key, url.href);
    } else if (
      addHistory &&
      !url.searchParams.has(key) &&
      !push &&
      addedParams()[key] === url.href
    ) {
      stepBack(url.href);
    } else {
      replace(url.href);
    }
  }

  const store = writable(read(), (set) => {
    if (typeof window === "undefined") return;
    function handlePopstate() {
      finishStepBack?.();
      if (!waitingWrites?.has(key)) set(read());
    }
    window.addEventListener("popstate", handlePopstate);
    return () => window.removeEventListener("popstate", handlePopstate);
  });

  return {
    subscribe: store.subscribe,
    set(value) {
      store.set(value);
      write(value);
    },
    update(callback) {
      store.update((value) => {
        const next = callback(value);
        write(next);
        return next;
      });
    },
  };
}
