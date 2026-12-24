<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @restProps {a}
   */

  /** Read before the props, which default to these icons. */
  const { Close = BuiltinClose, Menu = BuiltinMenu } = getIconContext();

  /** Set to `false` to hide the side nav by default */
  export let expandedByDefault = true;

  /**
   * Set to `true` to open the side nav.
   * @bindable writable
   */
  export let isSideNavOpen = false;

  /**
   * Specify the ARIA label for the header.
   * @type {string | undefined}
   */
  export let uiShellAriaLabel = undefined;

  /**
   * Specify the `href` attribute.
   * @type {string | undefined}
   */
  export let href = undefined;

  /**
   * Specify the company name.
   *
   * Alternatively, use the named slot "company".
   * @type {string | undefined}
   * @example
   * ```svelte
   * <Header>
   *   <span slot="company">IBM</span>
   * </Header>
   * ```
   */
  export let companyName = undefined;

  /**
   * Specify the platform name.
   * Alternatively, use the named slot "platform".
   * @example
   * ```svelte
   * <Header>
   *   <span slot="platform">Platform Name</span>
   * </Header>
   * ```
   */
  export let platformName = "";

  /** Set to `true` to persist the hamburger menu */
  export let persistentHamburgerMenu = false;

  /**
   * The window width (px) at which the SideNav is expanded and the
   * hamburger menu is hidden. Defaults to Carbon's "large" breakpoint
   * (`breakpoints.lg` in `src/Breakpoint/breakpoints.js`).
   */
  export let expansionBreakpoint = EXPANSION_BREAKPOINT;

  /**
   * Obtain a reference to the HTML anchor element.
   * @bindable readonly
   * @type {null | HTMLAnchorElement}
   */
  export let ref = null;

  /**
   * Specify the icon to render for the closed state.
   * @type {Icon}
   */
  export let iconMenu = /** @type {Icon} */ (Menu);

  /**
   * Specify the icon to render for the opened state.
   * @type {Icon}
   */
  export let iconClose = /** @type {Icon} */ (Close);

  /**
   * Specify the ARIA label for the hamburger menu.
   * Defaults to "Open menu" or "Close menu" based on `isSideNavOpen` state.
   * @type {string | undefined}
   */
  export let ariaLabelMenu = undefined;

  /**
   * Set to `"classic"` for the mixed UI Shell theme (Gray 100 header).
   * Use with `SideNav` `theme="classic"` (White side nav).
   * Requires `carbon-components-svelte/css/all.css`.
   * @type {"classic" | undefined}
   */
  export let theme = undefined;

  import { onMount, setContext } from "svelte";
  import { writable } from "svelte/store";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinMenu from "../icons/MenuIcon.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { resolveLinkRel } from "../utils/link-rel.js";
  import { overflowTitle } from "../utils/overflow-title.js";
  import HamburgerMenu from "./HamburgerMenu.svelte";
  import {
    EXPANSION_BREAKPOINT,
    isExpansionWidth,
  } from "./expansion-breakpoint.js";
  import {
    isHeaderNavCrowded,
    isSideNavPressRail,
    shouldRenderHamburgerMenu,
    trackHeaderRendered,
  } from "./nav-store.js";

  onMount(() => trackHeaderRendered());

  /** @type {null | HTMLSpanElement} */
  let nameRef = null;
  /** @type {undefined | number} */
  let winWidth;
  /** @type {boolean | undefined} */
  let wasAboveBreakpoint;

  /** @type {import("svelte/store").Writable<number>} */
  const sharedExpansionBreakpoint = writable(expansionBreakpoint);
  /** @type {import("svelte/store").Writable<number | undefined>} */
  const sharedWinWidth = writable(undefined);

  // `HeaderNav` reads these to switch at a custom `expansionBreakpoint`.
  setContext("carbon:Header", {
    expansionBreakpoint: sharedExpansionBreakpoint,
    winWidth: sharedWinWidth,
  });

  $: breakpoint = $isHeaderNavCrowded
    ? Number.POSITIVE_INFINITY
    : expansionBreakpoint;
  $: $sharedExpansionBreakpoint = breakpoint;
  $: $sharedWinWidth = winWidth;
  let userExplicitlySet = false;
  // The block below closes the nav until the width is known. A press rail
  // starts as the app set it.
  const startedOpen = isSideNavOpen;
  let pressRailSeen = false;

  $: isAboveBreakpoint = isExpansionWidth(winWidth, breakpoint);

  // Only auto-set isSideNavOpen on initial mount or when crossing the breakpoint threshold.
  // This prevents mobile browser scroll events (which cause minor width changes
  // due to address bar hide/show) from unexpectedly closing the nav.
  $: {
    const shouldAutoExpand =
      expandedByDefault && isAboveBreakpoint && !persistentHamburgerMenu;

    if (wasAboveBreakpoint === undefined) {
      // Initial mount: set based on current viewport
      isSideNavOpen = shouldAutoExpand;
    } else if ($isSideNavPressRail) {
      if (!pressRailSeen) {
        pressRailSeen = true;
        isSideNavOpen = startedOpen;
      }
    } else if (wasAboveBreakpoint !== isAboveBreakpoint) {
      // Crossed breakpoint threshold: apply the responsive default for the
      // new viewport. In `persistentHamburgerMenu` mode there is no responsive
      // default (the hamburger is always shown and the nav is fully
      // user-controlled), so preserve a state the user just toggled. In the
      // default mode the hamburger only appears on mobile, so a mobile toggle
      // must NOT suppress auto-expand when returning to desktop.
      // The flag is one-shot — reset so subsequent crossings auto-expand.
      if (!(persistentHamburgerMenu && userExplicitlySet)) {
        isSideNavOpen = shouldAutoExpand;
      }
      userExplicitlySet = false;
    }

    wasAboveBreakpoint = isAboveBreakpoint;
  }

  // Naming and description belong on the banner landmark, not the name link.
  $: ({
    ariaLabel: consumerAriaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: linkProps,
  } = splitAriaNaming($$restProps));

  // An explicit label wins over the visible names; omit an empty one. A
  // consumer `aria-labelledby` replaces the visible-name fallback.
  $: ariaLabel =
    uiShellAriaLabel ??
    consumerAriaLabel ??
    (ariaLabelledBy ? undefined : companyName || platformName || undefined);
  $: hamburgerAriaLabel =
    ariaLabelMenu ?? (isSideNavOpen ? "Close menu" : "Open menu");
</script>

<svelte:window bind:innerWidth={winWidth} />

<header
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledBy}
  aria-describedby={ariaDescribedBy}
  class:bx--header={true}
  class:bx--header--ui-shell-classic={theme === "classic"}
>
  <slot name="skipToContent" />
  {#if ($shouldRenderHamburgerMenu && winWidth !== undefined && (!isAboveBreakpoint || $isSideNavPressRail)) || persistentHamburgerMenu}
    <HamburgerMenu
      bind:isOpen={isSideNavOpen}
      on:click={() => {
        userExplicitlySet = true;
      }}
      {iconClose}
      {iconMenu}
      ariaLabel={hamburgerAriaLabel}
    />
  {/if}
  {#if companyName || platformName || $$slots.company || $$slots.platform}
    <a
      {href}
      rel={resolveLinkRel(linkProps.target, linkProps.rel)}
      class:bx--header__name={true}
      bind:this={ref}
      use:overflowTitle={{
        measure: nameRef,
        lazy: true,
        title: linkProps.title,
      }}
      {...linkProps}
      on:click
    >
      {#if $$slots.company || $$slots.platform}
        {#if companyName || $$slots.company}
          <span class:bx--header__name--prefix={true}
            ><slot name="company">{companyName}&nbsp;</slot></span
          >
        {/if}
        <slot name="platform">{platformName}</slot>
      {:else}
        <!-- One flex item, so a name in Latin letters keeps its order in RTL. -->
        <span bind:this={nameRef}
          >{#if companyName}<span class:bx--header__name--prefix={true}
              >{companyName}&nbsp;</span
            >{/if}{platformName}</span
        >
      {/if}
    </a>
  {/if}
  <slot />
</header>
