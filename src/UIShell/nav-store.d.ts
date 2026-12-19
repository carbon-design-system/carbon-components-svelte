import type { Readable, Writable } from "svelte/store";

export declare const shouldRenderHamburgerMenu: Writable<boolean>;
export declare const isSideNavCollapsed: Writable<boolean>;
export declare const isSideNavRail: Writable<boolean>;
export declare const isSideNavMobile: Writable<boolean>;

/**
 * The resizable `SideNav`'s rendered width in pixels, or `undefined` when
 * it isn't resizable.
 */
export declare const sideNavWidth: Writable<number | undefined>;

/** Whether a `Header` is currently mounted. */
export declare const isHeaderRendered: Writable<boolean>;

/** Whether the `Header` is in focus mode (`immersive`). */
export declare const shellImmersive: Writable<boolean>;

/** Whether the header and side nav hidden by focus mode are peeked. */
export declare const shellPeek: Writable<boolean>;

/**
 * Whether a `Header` covers the top of the page: one is mounted and it
 * isn't in focus mode.
 */
export declare const headerInFlow: Readable<boolean>;

/** The fixed `Header`'s height in pixels. */
export declare const UI_SHELL_HEADER_HEIGHT: 48;

/** The most recently mounted `HamburgerMenu` trigger button. */
export declare const hamburgerMenuRef: Writable<HTMLButtonElement | null>;

/**
 * Count a mounted `Header` so `isHeaderRendered` stays `true` until the
 * last one unmounts. Returns the callback to run on unmount.
 */
export declare function trackHeaderRendered(): () => void;
