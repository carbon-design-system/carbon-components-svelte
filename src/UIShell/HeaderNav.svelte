<script>
  /**
   * Set to `true` to render a list of links, where each link is a Tab stop
   * and a `HeaderNavMenu` is a button that shows more links, instead of a
   * menu bar. Read once, on mount.
   */
  export let links = false;

  import { getContext, onMount, setContext } from "svelte";
  import { readable } from "svelte/store";
  import { createIdScope } from "../utils/id-scope.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { createMenubar } from "../utils/menubar.js";
  import { EXPANSION_BREAKPOINT } from "./expansion-breakpoint.js";
  import { getNavStores } from "./nav-store.js";

  // Top-level items register here so the bar is a single Tab stop that the
  // arrow keys rove through.
  const layoutDirection = getLayoutDirection();
  /** @type {HTMLUListElement | null} */
  let menubarRef = null;
  const menubar = createMenubar({
    rtl: () => resolveLayoutDirection($layoutDirection, menubarRef) === "rtl",
    typeahead: !links,
  });
  /** @type {(node: HTMLElement, submenu?: { isOpen: () => boolean; open: () => void; close: () => void }) => void} */
  const registerItem = menubar.register;
  /** @type {(node: HTMLElement) => void} */
  const unregisterItem = menubar.unregister;
  /** @type {(node: HTMLElement, isCurrent: boolean) => void} */
  const setCurrent = menubar.setCurrent;
  /** @type {import("svelte/store").Readable<HTMLElement | undefined>} */
  const tabStop = menubar.tabStop;
  /** @type {"horizontal" | "vertical"} */
  const orientation = menubar.orientation;

  onMount(() => menubar.destroy);

  createIdScope($$restProps.id, "header-nav");

  setContext("carbon:HeaderNav", {
    registerItem,
    unregisterItem,
    setCurrent,
    tabStop,
    orientation,
    links,
  });

  const { expansionBreakpoint, winWidth } = getContext("carbon:Header") ?? {
    expansionBreakpoint: readable(EXPANSION_BREAKPOINT),
    winWidth: readable(undefined),
  };

  // A contained shell measures its container, which the `lg` media query
  // can't see, so it always uses the marker classes.
  const { contained } = getNavStores();

  // Only a custom breakpoint (or a container) with a known width needs
  // marker classes. The default path stays pure CSS so server-rendered
  // pages don't shift layout.
  $: custom =
    ($expansionBreakpoint !== EXPANSION_BREAKPOINT || contained) &&
    $winWidth !== undefined;
  $: expanded = custom && $winWidth >= $expansionBreakpoint;
</script>

<nav
  class:bx--header__nav={true}
  class:bx--header__nav--expanded={custom && expanded}
  class:bx--header__nav--collapsed={custom && !expanded}
  {...$$restProps}
>
  <ul
    bind:this={menubarRef}
    role={links ? undefined : "menubar"}
    class:bx--header__menu-bar={true}
    on:keydown={menubar.handleKeydown}
    on:focusin={menubar.handleFocusin}
  >
    <slot />
  </ul>
</nav>
