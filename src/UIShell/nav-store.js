// @ts-check
import { derived, writable } from "svelte/store";

export const shouldRenderHamburgerMenu = writable(false);
export const isSideNavCollapsed = writable(false);
export const isSideNavRail = writable(false);
export const isSideNavMobile = writable(false);

/**
 * The resizable `SideNav`'s rendered width in pixels, so `Content` can
 * offset its left margin by it. `undefined` when the side nav isn't
 * resizable (or is a rail), leaving Carbon's fixed-width offset in place.
 * @type {import("svelte/store").Writable<number | undefined>}
 */
export const sideNavWidth = writable(undefined);

/**
 * Whether a `Header` is currently mounted, so unrelated components (for
 * example a sticky `Toolbar`) can default their offset below the fixed
 * header without requiring the consumer to wire it up manually.
 */
export const isHeaderRendered = writable(false);

/**
 * Whether the `Header` is in focus mode (`immersive`): the header and side
 * nav are moved off-screen and `Content` takes the whole window. `Header`
 * sets it while its script runs, so the server renders the final layout,
 * and resets it when it is destroyed.
 */
export const shellImmersive = writable(false);

/**
 * Whether the header and side nav, hidden by focus mode, are shown over the
 * page because the pointer rests at the window's edge or focus is inside
 * them. Only set in the browser.
 */
export const shellPeek = writable(false);

/**
 * Whether a `Header` covers the top of the page: one is mounted and it isn't
 * in focus mode. Sticky offsets (`Toolbar`, `SidePanel`, the sticky stack)
 * read this, not `isHeaderRendered`, so they move up with the header. A peek
 * doesn't change it: the peeked header slides over the page and its bars.
 * @type {import("svelte/store").Readable<boolean>}
 */
export const headerInFlow = derived(
  [isHeaderRendered, shellImmersive],
  ([rendered, immersive]) => rendered && !immersive,
);

/**
 * The fixed `Header`'s height in pixels: `.bx--header`'s `mini-units(6)`
 * in _header.scss. `Header` has no prop to change it.
 */
export const UI_SHELL_HEADER_HEIGHT = 48;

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
