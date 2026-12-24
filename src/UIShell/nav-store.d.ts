import type { Writable } from "svelte/store";

export declare const shouldRenderHamburgerMenu: Writable<boolean>;
export declare const isSideNavCollapsed: Writable<boolean>;
export declare const isSideNavRail: Writable<boolean>;
export declare const isSideNavMobile: Writable<boolean>;

/** Whether the links of `HeaderNav` are too wide for the header. */
export declare const isHeaderNavCrowded: Writable<boolean>;

/**
 * The resizable `SideNav`'s rendered width in pixels, or `undefined` when
 * it isn't resizable.
 */
export declare const sideNavWidth: Writable<number | undefined>;

/** Whether a `Header` is currently mounted. */
export declare const isHeaderRendered: Writable<boolean>;

/** The fixed `Header`'s height in pixels. */
export declare const UI_SHELL_HEADER_HEIGHT: 48;

/** The most recently mounted `HamburgerMenu` trigger button. */
export declare const hamburgerMenuRef: Writable<HTMLButtonElement | null>;

/** The most recently mounted `Content`. */
export declare const contentRef: Writable<HTMLElement | null>;

/**
 * Count a mounted `Header` so `isHeaderRendered` stays `true` until the
 * last one unmounts. Returns the callback to run on unmount.
 */
export declare function trackHeaderRendered(): () => void;
