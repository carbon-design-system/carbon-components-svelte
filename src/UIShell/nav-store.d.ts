import type { Readable, Writable } from "svelte/store";

export declare const shouldRenderHamburgerMenu: Writable<boolean>;
export declare const isSideNavCollapsed: Writable<boolean>;
export declare const isSideNavRail: Writable<boolean>;
export declare const isSideNavMobile: Writable<boolean>;

/** Whether a `SideNav` shows, as a rail or open. */
export declare const isSideNavShown: Writable<boolean>;

/** Whether the side nav is a rail that opens with a press. */
export declare const isSideNavPressRail: Writable<boolean>;

/** Whether the links of `HeaderNav` are too wide for the header. */
export declare const isHeaderNavCrowded: Writable<boolean>;

/**
 * The resizable `SideNav`'s rendered width in pixels, or `undefined` when
 * it isn't resizable.
 */
export declare const sideNavWidth: Writable<number | undefined>;

/** Whether a `Header` is currently mounted. */
export declare const isHeaderRendered: Writable<boolean>;

/** Whether the `Header` is in focus mode. */
export declare const shellFocusMode: Writable<boolean>;

/** Whether the shell that focus mode hides shows over the page for now. */
export declare const shellPeek: Writable<boolean>;

/** The `Header`'s height in pixels, until it measures its own. */
export declare const UI_SHELL_HEADER_HEIGHT: 48;

/** The `Header`'s height in pixels. */
export declare const headerHeight: Writable<number>;

/**
 * The room in pixels that `Header` keeps at the top of the window: `0`
 * without a header, in focus mode, or where it scrolls with the page.
 */
export declare const headerOffset: Readable<number>;

/** The height in pixels of a `ShellBanner` above the `Header`. */
export declare const shellOffset: Writable<number>;

/** Where the page begins to show: below the `ShellBanner` and the `Header`. */
export declare const shellBottom: Readable<number>;

/** Whether `Header` scrolls with the page, for a `SubHeader` on a phone. */
export declare const isHeaderReleased: Readable<boolean>;

/** Count a mounted `SubHeader`. Returns the callback to run on unmount. */
export declare function trackSubHeaderRendered(): () => void;

/** The most recently mounted `HamburgerMenu` trigger button. */
export declare const hamburgerMenuRef: Writable<HTMLButtonElement | null>;

/** The most recently mounted `Content`. */
export declare const contentRef: Writable<HTMLElement | null>;

/** The "More" button of a mounted `BottomNav`. */
export declare const bottomNavMoreRef: Writable<HTMLButtonElement | null>;

/**
 * Count a mounted `Header` so `isHeaderRendered` stays `true` until the
 * last one unmounts. Returns the callback to run on unmount.
 */
export declare function trackHeaderRendered(): () => void;

/** Context key for a `UIShellContainer`'s own nav stores. */
export declare const NAV_STORES_CONTEXT: "carbon:UIShellNav";

export interface NavStores {
  shouldRenderHamburgerMenu: Writable<boolean>;
  isSideNavCollapsed: Writable<boolean>;
  isSideNavRail: Writable<boolean>;
  isSideNavMobile: Writable<boolean>;
  isSideNavShown: Writable<boolean>;
  isSideNavPressRail: Writable<boolean>;
  isHeaderNavCrowded: Writable<boolean>;
  sideNavWidth: Writable<number | undefined>;
  shellFocusMode: Writable<boolean>;
  shellPeek: Writable<boolean>;
  shellOffset: Writable<number>;
  headerHeight: Writable<number>;
  headerOffset: Readable<number>;
  shellBottom: Readable<number>;
  hamburgerMenuRef: Writable<HTMLButtonElement | null>;
  contentRef: Writable<HTMLElement | null>;
  bottomNavMoreRef: Writable<HTMLButtonElement | null>;
  trackHeaderRendered: () => () => void;
  isHeaderReleased: Readable<boolean>;
  trackSubHeaderRendered: () => () => void;
  /** The container's width in pixels; `undefined` outside a container. */
  containerWidth: Readable<number | undefined>;
  contained: boolean;
  /**
   * The default id of the shell's `Content`, which `SkipToContent` links to:
   * `"main-content"` on a page, and unique to each container.
   */
  contentId: string;
}

/** Fresh stores for one contained shell. */
export declare function createNavStores(
  containerWidth: Readable<number | undefined>,
  contentId: string,
): NavStores;

/** The nav stores for the shell a component belongs to. Call during init. */
export declare function getNavStores(): NavStores;
