<script>
  /**
   * Set to `true` to render a list of links, where each link is a Tab stop
   * and a `HeaderNavMenu` is a button that shows more links, instead of a
   * menu bar. Read once, on mount. Always on in a `SubHeader`.
   */
  export let links = false;

  /**
   * Specify the text of the menu with the items that don't fit in a
   * `SubHeader`.
   */
  export let moreText = "More";

  import { getContext, onMount, setContext } from "svelte";
  import { readable } from "svelte/store";
  import { createIdScope } from "../utils/id-scope.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { createMenubar } from "../utils/menubar.js";
  import HeaderNavItem from "./HeaderNavItem.svelte";
  import HeaderNavMenu from "./HeaderNavMenu.svelte";
  import { EXPANSION_BREAKPOINT } from "./expansion-breakpoint.js";
  import { headerNavFit } from "./header-nav-fit.js";
  import { getNavStores } from "./nav-store.js";

  const inSubHeader = getContext("carbon:SubHeader") !== undefined;
  const asLinks = links || inSubHeader;

  // Top-level items register here so the bar is a single Tab stop that the
  // arrow keys rove through.
  const layoutDirection = getLayoutDirection();
  /** @type {HTMLUListElement | null} */
  let menubarRef = null;
  const menubar = createMenubar({
    rtl: () => resolveLayoutDirection($layoutDirection, menubarRef) === "rtl",
    typeahead: !asLinks,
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

  let mounted = false;
  /** @type {import("./header-nav-fit.js").HeaderNavOverflowLink[]} */
  let overflow = [];

  onMount(() => {
    mounted = true;
    return menubar.destroy;
  });

  /** @type {(list: HTMLUListElement) => void | ReturnType<typeof headerNavFit>} */
  function fit(list) {
    if (!inSubHeader) return;
    return headerNavFit(list, (links) => {
      overflow = links;
    });
  }

  // The hidden link does the work, so its own handlers and a router see
  // the click.
  /** @type {(event: MouseEvent, node: HTMLAnchorElement) => void} */
  function forwardClick(event, node) {
    event.preventDefault();
    node.dispatchEvent(new MouseEvent("click", event));
  }

  createIdScope($$restProps.id, "header-nav");

  setContext("carbon:HeaderNav", {
    registerItem,
    unregisterItem,
    setCurrent,
    tabStop,
    orientation,
    links: asLinks,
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
    use:fit
    role={asLinks ? undefined : "menubar"}
    class:bx--header__menu-bar={true}
    on:keydown={menubar.handleKeydown}
    on:focusin={menubar.handleFocusin}
  >
    <slot />
    {#if inSubHeader && mounted}
      <HeaderNavMenu text={moreText} data-more>
        {#each overflow as { node, href, target, text, label, count } (node)}
          <HeaderNavItem
            {href}
            {target}
            {text}
            {count}
            aria-label={label}
            on:click={(event) => forwardClick(event, node)}
          />
        {/each}
      </HeaderNavMenu>
    {/if}
  </ul>
</nav>
