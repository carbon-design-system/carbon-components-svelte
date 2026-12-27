<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @event {{ focusMode: false; trigger: "escape-key" | "close-button" }} focus-mode:change - The user ends focus mode with Escape or with the button in the corner. Fires before `focusMode` changes; call `preventDefault()` to keep it on.
   * @restProps {a}
   */

  /** Read before the props, which default to these icons. */
  const {
    Close = BuiltinClose,
    Menu = BuiltinMenu,
    Minimize = BuiltinMinimize,
  } = getIconContext();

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
   * Set to `true` for focus mode: the header and side nav move off-screen,
   * and `Content` gets the whole window. They slide back over the page while
   * the pointer rests at the top or inline-start edge of the window, or
   * keyboard focus is inside them. A button in the top corner ends it, and
   * so does Escape. Use it with one `Header` on the page.
   * @bindable writable
   */
  export let focusMode = false;

  /**
   * Specify the shortcut of the button in the corner that ends focus mode.
   * Give the toggle in your header the same one. Set to `""` for none.
   */
  export let focusModeShortcut = "mod+.";

  /** Specify the label and tooltip of the button that ends focus mode */
  export let exitFocusModeText = "Exit focus mode";

  /**
   * Specify the text screen readers hear when focus mode turns on or off
   * while focus is outside the header, such as from a shortcut. A toggle in
   * the header announces its own `aria-pressed`.
   * @type {(focusMode: boolean) => string}
   */
  export let focusModeDescription = defaultFocusModeDescription;

  import {
    createEventDispatcher,
    // eslint-disable-next-line no-restricted-imports -- the only hook the server runs after a render
    onDestroy,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { writable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import {
    SHELL_PEEK_ENTER_DELAY_MS,
    SHELL_PEEK_LEAVE_DELAY_MS,
  } from "../constants/timing.js";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinMenu from "../icons/MenuIcon.svelte";
  import BuiltinMinimize from "../icons/Minimize.svelte";
  import { focusSection } from "../utils/active-section.js";
  import { announce } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { createDelayedSetter } from "../utils/delayed-setter.js";
  import { dismiss } from "../utils/dismiss.js";
  import { getIconContext } from "../utils/icon-context.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { resolveLinkRel } from "../utils/link-rel.js";
  import { overflowTitle } from "../utils/overflow-title.js";
  import { rafThrottle } from "../utils/raf-throttle.js";
  import { observeResize } from "../utils/shared-observer.js";
  import HamburgerMenu from "./HamburgerMenu.svelte";
  import {
    EXPANSION_BREAKPOINT,
    isExpansionWidth,
  } from "./expansion-breakpoint.js";
  import { atShellEdge, isFreeEscape } from "./focus-mode.js";
  import { getNavStores, UI_SHELL_HEADER_HEIGHT } from "./nav-store.js";

  const {
    contentRef,
    headerHeight,
    isHeaderNavCrowded,
    isHeaderReleased,
    isSideNavPressRail,
    shellFocusMode,
    shellPeek,
    shouldRenderHamburgerMenu,
    trackHeaderRendered,
    containerWidth,
    contained,
  } = getNavStores();

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  onMount(() => trackHeaderRendered());

  /**
   * @param {boolean} on
   * @returns {string}
   */
  function defaultFocusModeDescription(on) {
    return on ? "Focus mode on" : "Focus mode off";
  }

  /** @type {null | HTMLElement} */
  let headerRef = null;
  /** @type {null | HTMLButtonElement} */
  let exitRef = null;
  /** @type {null | HTMLElement} */
  let returnRef = null;
  let mounted = false;
  let prevFocusMode = focusMode;
  // Either one brings the hidden shell back over the page.
  let focusInside = false;
  let pointerInside = false;
  // What the pointer last asked for, so moving on inside the shell or the
  // page doesn't restart the delay.
  let pointerWanted = false;
  /** @type {null | { x: number, y: number, target: EventTarget | null }} */
  let lastPointer = null;
  const schedulePointer = createDelayedSetter();
  const schedulePointerUpdate = rafThrottle(updatePointer);

  /**
   * The side nav hangs below the header, so the two hide and show as one.
   * @param {EventTarget | null | undefined} node
   * @returns {boolean}
   */
  function inShell(node) {
    if (!(node instanceof Element)) return false;
    return !!headerRef?.contains(node) || node.closest(".bx--side-nav") != null;
  }

  /**
   * A click focuses a button without `:focus-visible`. Only the pointer then
   * keeps the shell, so it hides once the pointer leaves.
   * @param {EventTarget | null | undefined} node
   * @returns {boolean}
   */
  function keyboardFocusIn(node) {
    return (
      inShell(node) && /** @type {Element} */ (node).matches(":focus-visible")
    );
  }

  /** The menu button is no layer: it follows the side nav. */
  function hasOpenMenu() {
    return !!headerRef?.querySelector(
      '[aria-expanded="true"]:not(.bx--header__menu-trigger)',
    );
  }

  /** @param {"escape-key" | "close-button"} trigger */
  function endFocusMode(trigger) {
    if (
      dispatch(
        "focus-mode:change",
        { focusMode: false, trigger },
        { cancelable: true },
      )
    ) {
      focusMode = false;
    }
  }

  // One layer for each Escape: an open menu, which closes itself, then the
  // shell over the page, then focus mode.
  /** @param {Event} event */
  function handleKeydown(event) {
    if (!isFreeEscape(/** @type {KeyboardEvent} */ (event))) return;
    if (hasOpenMenu()) return;
    if (!peek) {
      endFocusMode("escape-key");
      return;
    }
    schedulePointer.cancel();
    pointerInside = false;
    // Focus can't stay on what is about to leave the window. Not the button in
    // the corner if there is a `Content`: its tooltip would take the next
    // Escape.
    if (inShell(document.activeElement)) {
      if ($contentRef) focusSection($contentRef);
      else exitRef?.focus();
    }
    focusInside = false;
  }

  /** @param {Event} event */
  function handleFocusin(event) {
    focusInside = keyboardFocusIn(event.target);
  }

  // At once, so the leaving header doesn't cover what was just focused near
  // the top of the page (WCAG 2.4.11).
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
    const onExit = target instanceof Node && !!exitRef?.contains(target);
    // An open menu can hang outside the header, and keeps it either way.
    const wanted =
      inShell(target) ||
      (pointerInside && hasOpenMenu()) ||
      (!onExit && atShellEdge(x, y, window.innerWidth, rtl));
    if (wanted === pointerWanted) return;
    pointerWanted = wanted;
    if (wanted === pointerInside) {
      schedulePointer.cancel();
      return;
    }
    schedulePointer(
      wanted ? SHELL_PEEK_ENTER_DELAY_MS : SHELL_PEEK_LEAVE_DELAY_MS,
      () => {
        pointerInside = wanted;
      },
    );
  }

  // A touch can't rest at an edge, so it never brings the shell back.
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

  function resetPeek() {
    schedulePointer.cancel();
    schedulePointerUpdate.cancel();
    lastPointer = null;
    pointerInside = false;
    pointerWanted = false;
  }

  /** @param {boolean} on */
  function syncFocusMode(on) {
    resetPeek();
    const active = document.activeElement;
    focusInside = on && keyboardFocusIn(active);
    const fromHeader = !!headerRef?.contains(active);
    if (on) {
      returnRef = fromHeader ? /** @type {HTMLElement} */ (active) : null;
    } else if (exitRef && exitRef === active) {
      // The button goes with focus mode.
      const target = returnRef?.isConnected ? returnRef : $contentRef;
      if (target) tick().then(() => focusSection(target));
    }
    if (!fromHeader) {
      announce(focusModeDescription(on), { channel: "focus-mode" });
    }
  }

  // Before `peek`, which reads what this resets.
  $: if (mounted && focusMode !== prevFocusMode) {
    prevFocusMode = focusMode;
    syncFocusMode(focusMode);
  }
  $: $shellFocusMode = focusMode;
  $: peek = focusMode && (focusInside || pointerInside);
  $: if (mounted) $shellPeek = peek;

  onMount(() => {
    mounted = true;
    // A header that isn't drawn, as on paper, has no height.
    const node = /** @type {HTMLElement} */ (headerRef);
    const stopResize = observeResize(node, () => {
      $headerHeight = node.offsetHeight || UI_SHELL_HEADER_HEIGHT;
    });
    return () => {
      stopResize();
      resetPeek();
      announce("", { channel: "focus-mode" });
    };
  });

  // The server runs this too, so the next request starts out of focus mode.
  onDestroy(() => {
    shellFocusMode.set(false);
    shellPeek.set(false);
  });

  /** @type {null | HTMLSpanElement} */
  let nameRef = null;
  /** @type {undefined | number} */
  let windowWidth;
  // A contained shell goes by its container's width.
  /** @type {undefined | number} */
  let winWidth;
  $: winWidth = contained ? $containerWidth : windowWidth;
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

  $: isAboveBreakpoint = isExpansionWidth(winWidth, breakpoint, contained);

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

<svelte:window bind:innerWidth={windowWidth} />

<!-- Focus mode only moves the shell. `inert`, `aria-hidden` or
  `visibility: hidden` would take it out of the Tab order, and focus inside
  is what brings it back. -->
<header
  bind:this={headerRef}
  use:dismiss={{
    enabled: focusMode,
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
  class:bx--header--released={$isHeaderReleased}
  class:bx--header--ui-shell-classic={theme === "classic"}
  class:bx--header--focus-mode={focusMode}
  class:bx--header--peek={peek}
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
{#if focusMode}
  <!-- Outside the header, which moves away -->
  <div class:bx--header__exit-focus-mode={true}>
    <Button
      bind:ref={exitRef}
      kind="ghost"
      icon={Minimize}
      iconDescription={exitFocusModeText}
      tooltipAlign="bottom-end"
      shortcut={focusModeShortcut}
      on:click={() => endFocusMode("close-button")}
    />
  </div>
{/if}
