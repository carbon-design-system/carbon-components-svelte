<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @restProps {a}
   * @event {{ immersive: boolean; trigger: "escape-key" | "handle" }} immersive:change - The user ends focus mode with Escape or the exit button. Fires before `immersive` changes; call `preventDefault()` to keep focus mode on.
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

  /**
   * Set to `true` for focus mode: the header and side nav move off-screen
   * and `Content` takes the whole window. They slide back over the page,
   * without moving it, while the pointer rests at the window's top or
   * inline-start edge or focus is inside them, so Tab still reaches every
   * header action. Escape ends focus mode (see `immersiveCloseOn`), and on
   * touch screens a button at the window's top inline-end corner does.
   * Mount one `Header` per page.
   * @bindable writable
   */
  export let immersive = false;

  /**
   * Specify what ends focus mode, besides the app setting `immersive`.
   * Escape pressed in a text field, an editor or a modal dialog, or one that
   * another handler prevented, never does. Set to `[]` to end focus mode
   * only from the app.
   * @type {ReadonlyArray<"escape">}
   */
  export let immersiveCloseOn = ["escape"];

  /**
   * Specify the delay in milliseconds the pointer rests at the window's top
   * or inline-start edge before the header and side nav hidden by focus
   * mode slide back. Focus inside them shows them at once.
   */
  export let peekEnterDelayMs = SHELL_PEEK_ENTER_DELAY_MS;

  /**
   * Specify the delay in milliseconds before the header and side nav hide
   * again once the pointer leaves them. Focus leaving them hides them at
   * once.
   */
  export let peekLeaveDelayMs = SHELL_PEEK_LEAVE_DELAY_MS;

  /**
   * Specify the text screen readers hear when focus mode turns on or off
   * while focus is outside the header, such as from Escape or a keyboard
   * shortcut. A toggle in the header announces its own `aria-pressed`.
   * @type {(immersive: boolean) => string}
   */
  export let immersiveDescription = defaultImmersiveDescription;

  /**
   * Specify the label and tooltip of the button that ends focus mode on
   * touch screens, which have no edge to hover.
   */
  export let exitImmersiveText = "Exit focus mode";

  import {
    createEventDispatcher,
    // eslint-disable-next-line no-restricted-imports -- the only hook the server runs after a render
    onDestroy,
    onMount,
    setContext,
  } from "svelte";
  import { writable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import {
    SHELL_PEEK_ENTER_DELAY_MS,
    SHELL_PEEK_LEAVE_DELAY_MS,
  } from "../constants/timing.js";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinMenu from "../icons/MenuIcon.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { createDelayedSetter } from "../utils/delayed-setter.js";
  import { dismiss } from "../utils/dismiss.js";
  import { getIconContext } from "../utils/icon-context.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { resolveLinkRel } from "../utils/link-rel.js";
  import { rafThrottle } from "../utils/raf-throttle.js";
  import HamburgerMenu from "./HamburgerMenu.svelte";
  import { EXPANSION_BREAKPOINT } from "./expansion-breakpoint.js";
  import { atShellEdge, escapeEndsImmersive } from "./immersive.js";
  import {
    shellImmersive,
    shellPeek,
    shouldRenderHamburgerMenu,
    trackHeaderRendered,
  } from "./nav-store.js";

  /**
   * @param {boolean} on
   * @returns {string}
   */
  function defaultImmersiveDescription(on) {
    return on ? "Focus mode on" : "Focus mode off";
  }

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  /** @type {null | HTMLElement} */
  let headerRef = null;
  let mounted = false;
  let prevImmersive = immersive;
  // While focus mode hides the shell, whether keyboard focus or the pointer
  // is in the header or side nav. Either one peeks them.
  let focusInside = false;
  let pointerInside = false;
  // What the pointer last asked for, so moving within the edge band or the
  // page doesn't restart the pending delay.
  let pointerWanted = false;
  /** @type {null | { x: number, y: number, target: EventTarget | null }} */
  let lastPointer = null;
  const schedulePointer = createDelayedSetter();
  const channel = createAnnouncerChannel(() => headerRef);

  /**
   * The side nav hangs below the header, so the two hide and peek as one.
   * @param {EventTarget | null | undefined} node
   * @returns {boolean}
   */
  function inShell(node) {
    if (!(node instanceof Element)) return false;
    return !!headerRef?.contains(node) || node.closest(".bx--side-nav") != null;
  }

  // A click focuses a button without `:focus-visible`, and only the pointer
  // then keeps the shell, so it hides once the pointer leaves. A text field
  // matches `:focus-visible` on a click too, and keeps it while the user
  // types in it.
  /**
   * @param {EventTarget | null | undefined} node
   * @returns {boolean}
   */
  function keyboardFocusIn(node) {
    if (!inShell(node)) return false;
    try {
      return /** @type {Element} */ (node).matches(":focus-visible");
    } catch {
      return true;
    }
  }

  /**
   * @param {boolean} next
   * @param {"escape-key" | "handle"} trigger
   */
  function requestImmersive(next, trigger) {
    if (
      !dispatch(
        "immersive:change",
        { immersive: next, trigger },
        { cancelable: true },
      )
    ) {
      return;
    }
    immersive = next;
  }

  /** @param {Event} event */
  function handleKeydown(event) {
    if (!immersiveCloseOn.includes("escape")) return;
    if (!escapeEndsImmersive(/** @type {KeyboardEvent} */ (event))) return;
    // An open header panel, menu or search takes this Escape first, and it
    // doesn't prevent it. The menu button is left out: its `aria-expanded`
    // follows the side nav, not a layer over the page.
    if (
      headerRef?.querySelector(
        '[aria-expanded="true"]:not(.bx--header__menu-trigger)',
      )
    ) {
      return;
    }
    requestImmersive(false, "escape-key");
  }

  /** @param {Event} event */
  function handleFocusin(event) {
    focusInside = keyboardFocusIn(event.target);
  }

  // Focus leaving the shell hides it at once, so the leaving header doesn't
  // cover what was just focused near the top of the page (WCAG 2.4.11).
  /** @param {Event} event */
  function handleFocusout(event) {
    if (!inShell(/** @type {FocusEvent} */ (event).relatedTarget)) {
      focusInside = false;
    }
  }

  function updatePointer() {
    if (!lastPointer) return;
    const { x, y, target } = lastPointer;
    const rtl = resolveLayoutDirection($layoutDirection, headerRef) === "rtl";
    const wanted = inShell(target) || atShellEdge(x, y, window.innerWidth, rtl);
    if (wanted === pointerWanted) return;
    pointerWanted = wanted;
    if (wanted === pointerInside) {
      schedulePointer.cancel();
      return;
    }
    schedulePointer(wanted ? peekEnterDelayMs : peekLeaveDelayMs, () => {
      pointerInside = wanted;
    });
  }

  const schedulePointerUpdate = rafThrottle(updatePointer);

  // A touch has no hover, so it never peeks; the exit button stands in.
  /** @param {Event} event */
  function handlePointermove(event) {
    const pointer = /** @type {PointerEvent} */ (event);
    if (pointer.pointerType === "touch") return;
    lastPointer = {
      x: pointer.clientX,
      y: pointer.clientY,
      target: event.target,
    };
    schedulePointerUpdate();
  }

  /** @param {boolean} on */
  function syncImmersive(on) {
    schedulePointer.cancel();
    schedulePointerUpdate.cancel();
    lastPointer = null;
    pointerInside = false;
    pointerWanted = false;
    focusInside = on && keyboardFocusIn(document.activeElement);
    // The toggle's `aria-pressed` speaks for a change made from the header.
    if (!headerRef?.contains(document.activeElement)) {
      channel.announce(immersiveDescription(on));
    }
  }

  // Before the peek is derived, which reads what this resets.
  $: if (mounted && immersive !== prevImmersive) {
    prevImmersive = immersive;
    syncImmersive(immersive);
  }
  // The server renders the final layout: `SideNav` and `Content` come after
  // the header and read this as they render.
  $: $shellImmersive = immersive;
  $: peek = immersive && (focusInside || pointerInside);
  $: if (mounted) $shellPeek = peek;

  onMount(() => trackHeaderRendered());

  onMount(() => {
    mounted = true;
    const disconnect = channel.connect();
    return () => {
      disconnect();
      schedulePointer.cancel();
      schedulePointerUpdate.cancel();
    };
  });

  // The server runs this too, so the next request starts out of focus mode.
  onDestroy(() => {
    shellImmersive.set(false);
    shellPeek.set(false);
  });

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

  $: $sharedExpansionBreakpoint = expansionBreakpoint;
  $: $sharedWinWidth = winWidth;
  let userExplicitlySet = false;

  $: isAboveBreakpoint =
    winWidth !== undefined && winWidth >= expansionBreakpoint;

  // Only auto-set isSideNavOpen on initial mount or when crossing the breakpoint threshold.
  // This prevents mobile browser scroll events (which cause minor width changes
  // due to address bar hide/show) from unexpectedly closing the nav.
  $: {
    const shouldAutoExpand =
      expandedByDefault && isAboveBreakpoint && !persistentHamburgerMenu;

    if (wasAboveBreakpoint === undefined) {
      // Initial mount: set based on current viewport
      isSideNavOpen = shouldAutoExpand;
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

<!-- Focus mode only moves the shell. `inert`, `aria-hidden` or
  `visibility: hidden` would take its actions out of the Tab order, and
  focus inside the shell is what shows it. -->
<header
  bind:this={headerRef}
  use:dismiss={{
    enabled: immersive,
    immediate: true,
    listeners: [
      { type: "keydown", handler: handleKeydown },
      { type: "focusin", handler: handleFocusin },
      { type: "focusout", handler: handleFocusout },
      {
        type: "pointermove",
        handler: handlePointermove,
        options: { passive: true },
      },
    ],
  }}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledBy}
  aria-describedby={ariaDescribedBy}
  class:bx--header={true}
  class:bx--header--ui-shell-classic={theme === "classic"}
  class:bx--header--immersive={immersive}
  class:bx--header--peek={peek}
>
  <slot name="skipToContent" />
  {#if ($shouldRenderHamburgerMenu && winWidth !== undefined && winWidth < expansionBreakpoint) || persistentHamburgerMenu}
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
      {...linkProps}
      on:click
    >
      {#if companyName || $$slots.company}
        <span class:bx--header__name--prefix={true}
          ><slot name="company">{companyName}&nbsp;</slot></span
        >
      {/if}
      <slot name="platform">{platformName}</slot>
    </a>
  {/if}
  <slot />
</header>
{#if immersive}
  <!-- Outside the header, which moves away. Shown only where no pointer
    can hover, so it never covers content for a mouse or pen. -->
  <div class:bx--header__exit-immersive={true}>
    <Button
      kind="ghost"
      size="small"
      icon={Close}
      iconDescription={exitImmersiveText}
      tooltipAlign="bottom-end"
      on:click={() => requestImmersive(false, "handle")}
    />
  </div>
{/if}
