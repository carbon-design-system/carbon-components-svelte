// @ts-check
import { getContext } from "svelte";
import { derived, readable, writable } from "svelte/store";
import { EXPANSION_BREAKPOINT } from "./expansion-breakpoint.js";

export const shouldRenderHamburgerMenu = writable(false);
export const isSideNavCollapsed = writable(false);
export const isSideNavRail = writable(false);
export const isSideNavMobile = writable(false);

/** Whether a `SideNav` shows, as a rail or open. */
export const isSideNavShown = writable(false);

/**
 * Whether the side nav is a rail that opens with a press. `Header` then
 * shows its menu button at every width, and leaves `isSideNavOpen` to it.
 */
export const isSideNavPressRail = writable(false);

/**
 * Whether the links of `HeaderNav` are too wide for the header, with every
 * action that can go already in the "More" menu of `HeaderUtilities`. The
 * header and side nav then act as below their breakpoint.
 */
export const isHeaderNavCrowded = writable(false);

/**
 * The resizable `SideNav`'s rendered width in pixels, so `Content` can
 * offset its left margin by it. `undefined` when the side nav isn't
 * resizable (or is a rail), leaving Carbon's fixed-width offset in place.
 * @type {import("svelte/store").Writable<number | undefined>}
 */
export const sideNavWidth = writable(undefined);

/** Whether a `Header` is currently mounted. */
export const isHeaderRendered = writable(false);

/**
 * Whether the `Header` is in focus mode. It sets this while its script runs,
 * so the server renders the side nav and content in their final place.
 */
export const shellFocusMode = writable(false);

/** Whether the shell that focus mode hides shows over the page for now. */
export const shellPeek = writable(false);

/** The `Header`'s height in pixels, until it measures its own. */
export const UI_SHELL_HEADER_HEIGHT = 48;

/** The `Header`'s height in pixels. A theme sets `--ccs-header-height`. */
export const headerHeight = writable(UI_SHELL_HEADER_HEIGHT);

/** Keep in step with the media query at the end of _header.scss. */
const SHORT_WINDOW = `(max-width: ${EXPANSION_BREAKPOINT / 16 - 0.02}rem) and (max-height: 24rem)`;

/** Below the `md` breakpoint. */
const PHONE = "(max-width: 41.98rem)";

/** @param {string} condition */
function mediaStore(condition) {
  return readable(false, (set) => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const query = window.matchMedia(condition);
    const update = () => set(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  });
}

const isShortWindow = mediaStore(SHORT_WINDOW);
const isPhone = mediaStore(PHONE);

/** Whether a `SubHeader` is mounted. */
const isSubHeaderRendered = writable(false);

/**
 * Whether `Header` scrolls with the page to leave the top of a phone to a
 * `SubHeader`.
 */
export const isHeaderReleased = derived(
  [isSubHeaderRendered, isPhone, isSideNavShown],
  ([rendered, phone, navShown]) => rendered && phone && !navShown,
);

/**
 * The room in pixels that `Header` keeps at the top of the window, so
 * unrelated components (for example a sticky `Toolbar`) can sit below it
 * without requiring the consumer to wire it up manually. `0` without a
 * header, in focus mode, or in a short window, where the header scrolls
 * with the page unless a side nav shows below it.
 */
export const headerOffset = derived(
  [
    isHeaderRendered,
    isShortWindow,
    isSideNavShown,
    isHeaderReleased,
    shellFocusMode,
    headerHeight,
  ],
  ([rendered, short, navShown, released, focusMode, height]) =>
    rendered && !released && !focusMode && (!short || navShown) ? height : 0,
);

/** The height in pixels of a `ShellBanner` above the `Header`. */
export const shellOffset = writable(0);

/** Where the page begins to show: below the `ShellBanner` and the `Header`. */
export const shellBottom = derived(
  [headerOffset, shellOffset],
  ([header, banner]) => header + banner,
);

let mountedSubHeaders = 0;

/**
 * Count a mounted `SubHeader`. Returns the callback to run on unmount.
 * @returns {() => void}
 */
export function trackSubHeaderRendered() {
  mountedSubHeaders += 1;
  isSubHeaderRendered.set(true);
  return () => {
    mountedSubHeaders -= 1;
    isSubHeaderRendered.set(mountedSubHeaders > 0);
  };
}

let mountedHeaders = 0;

/**
 * Count a mounted `Header` so `isHeaderRendered` stays `true` until the
 * last one unmounts. Returns the callback to run on unmount.
 * @returns {() => void}
 */
export function trackHeaderRendered() {
  mountedHeaders += 1;
  isHeaderRendered.set(true);
  return () => {
    mountedHeaders -= 1;
    isHeaderRendered.set(mountedHeaders > 0);
  };
}

/**
 * The most recently mounted `HamburgerMenu` trigger button, so `SideNav` can
 * return focus to it when the overlay closes via Escape.
 * @type {import("svelte/store").Writable<HTMLButtonElement | null>}
 */
export const hamburgerMenuRef = writable(null);

/**
 * The most recently mounted `Content`, so `SideNav` can move focus to the
 * page when a press on a link closes the overlay.
 * @type {import("svelte/store").Writable<HTMLElement | null>}
 */
export const contentRef = writable(null);

/**
 * The "More" button of a mounted `BottomNav`, which stands in for the
 * `HamburgerMenu` below the `md` breakpoint.
 * @type {import("svelte/store").Writable<HTMLButtonElement | null>}
 */
export const bottomNavMoreRef = writable(null);

/** Context key for a `UIShellContainer`'s own nav stores. */
export const NAV_STORES_CONTEXT = "carbon:UIShellNav";

/** @typedef {import("./nav-store.js").NavStores} NavStores */

/** The page-wide stores, for a shell fixed to the window. @type {NavStores} */
const windowStores = {
  shouldRenderHamburgerMenu,
  isSideNavCollapsed,
  isSideNavRail,
  isSideNavMobile,
  isSideNavShown,
  isSideNavPressRail,
  isHeaderNavCrowded,
  sideNavWidth,
  shellFocusMode,
  shellPeek,
  shellOffset,
  headerHeight,
  headerOffset,
  shellBottom,
  hamburgerMenuRef,
  contentRef,
  bottomNavMoreRef,
  trackHeaderRendered,
  isHeaderReleased,
  trackSubHeaderRendered,
  containerWidth: /* @__PURE__ */ readable(undefined),
  contained: false,
  contentId: "main-content",
};

/**
 * Fresh stores for one contained shell, so shells on the same page don't
 * share their open, collapsed or mobile state.
 * @param {import("svelte/store").Readable<number | undefined>} containerWidth
 * @param {string} contentId
 * @returns {NavStores}
 */
export function createNavStores(containerWidth, contentId) {
  const headerRendered = writable(false);
  const headerHeight = writable(UI_SHELL_HEADER_HEIGHT);
  return {
    shouldRenderHamburgerMenu: writable(false),
    isSideNavCollapsed: writable(false),
    isSideNavRail: writable(false),
    isSideNavMobile: writable(false),
    isSideNavShown: writable(false),
    isSideNavPressRail: writable(false),
    isHeaderNavCrowded: writable(false),
    sideNavWidth: writable(undefined),
    shellFocusMode: writable(false),
    shellPeek: writable(false),
    shellOffset: writable(0),
    headerHeight,
    headerOffset: derived(
      [headerRendered, headerHeight],
      ([rendered, height]) => (rendered ? height : 0),
    ),
    // `Content` scrolls below the header, so nothing covers its top.
    shellBottom: readable(0),
    hamburgerMenuRef: writable(null),
    contentRef: writable(null),
    bottomNavMoreRef: writable(null),
    trackHeaderRendered() {
      headerRendered.set(true);
      return () => headerRendered.set(false);
    },
    // Nothing scrolls the header of a container away.
    isHeaderReleased: readable(false),
    trackSubHeaderRendered: () => () => {},
    containerWidth,
    contained: true,
    contentId,
  };
}

/**
 * The nav stores for the shell a component belongs to: its
 * `UIShellContainer`'s, or the page-wide ones. Call during component init.
 * @returns {NavStores}
 */
export function getNavStores() {
  return getContext(NAV_STORES_CONTEXT) ?? windowStores;
}
