// @ts-check
import { writable } from "svelte/store";

export const shouldRenderHamburgerMenu = writable(false);
export const isSideNavCollapsed = writable(false);
export const isSideNavRail = writable(false);
export const isSideNavMobile = writable(false);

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

/**
 * Whether a `Header` is currently mounted, so unrelated components (for
 * example a sticky `Toolbar`) can default their offset below the fixed
 * header without requiring the consumer to wire it up manually.
 */
export const isHeaderRendered = writable(false);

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

/**
 * The most recently mounted `Content`, so `SideNav` can move focus to the
 * page when a press on a link closes the overlay.
 * @type {import("svelte/store").Writable<HTMLElement | null>}
 */
export const contentRef = writable(null);
