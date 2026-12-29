<script>
  /**
   * @event {null} open - Fires when the side nav opens.
   * @event {null} close - Fires when the side nav closes. Cancelable when a press on a link closes the nav that covers the page: call `preventDefault()` to keep it open.
   * @event {null} click:overlay - Fires when the overlay beside the side nav is clicked, before the side nav closes.
   * @event {{ width: number }} resize - Fires once the user finishes resizing the side nav (drag release, key press or double click) and the width changed.
   */

  /** Set to `true` to use the fixed variant */
  export let fixed = false;

  /**
   * Set to `true` to use the rail variant.
   * @bindable writable
   */
  export let rail = false;

  /**
   * Specify what opens the rail. With `"hover"`, it widens while the pointer
   * or the focus is on it. With `"press"`, it stays narrow and shows an
   * item's name beside its icon. Pressing a menu opens the nav over the page
   * until a page is chosen, and `isOpen` keeps it open beside the page.
   * Has no effect unless `rail` is `true`.
   * @type {"hover" | "press"}
   */
  export let railTrigger = "hover";

  /**
   * Specify the ARIA label for the nav.
   * @type {string | undefined}
   */
  export let ariaLabel = undefined;

  /**
   * Set to `true` to toggle the expanded state.
   * @bindable writable
   */
  export let isOpen = false;

  /**
   * The window width (px) at which the SideNav is expanded and the
   * hamburger menu is hidden. Defaults to Carbon's "large" breakpoint
   * (`breakpoints.lg` in `src/Breakpoint/breakpoints.js`).
   */
  export let expansionBreakpoint = EXPANSION_BREAKPOINT;

  /**
   * Set to `"classic"` for the mixed UI Shell theme (White side nav).
   * Use with `Header` `theme="classic"` (Gray 100 header).
   * Requires `carbon-components-svelte/css/all.css`.
   * @type {"classic" | undefined}
   */
  export let theme = undefined;

  /** Set to `true` to hide the line between the side nav and the page. */
  export let hideBorder = false;

  /**
   * Set to `false` to hide the line between the side nav and the page.
   * @deprecated use `hideBorder`
   */
  export let border = true;

  /**
   * Specify the scroll alignment used to bring the active item into view on mount.
   * Defaults to `"nearest"`, which only scrolls when the active item is out of view.
   * @type {"start" | "center" | "end" | "nearest"}
   */
  export let activeItemScrollBlock = "nearest";

  /**
   * Set to `true` to allow the user to resize the side nav by dragging its
   * edge. Has no effect when `rail` is `true`.
   */
  export let resizable = false;

  /**
   * The side nav's width in pixels, when `resizable` is `true`. Rendered
   * clamped to `[minWidth, maxWidth]`. Ignored otherwise; non-resizable
   * widths stay fixed by CSS per mode (`rail` vs. expanded).
   * @bindable writable
   */
  export let width = 256;

  /** Minimum width in pixels, when `resizable` is `true`. */
  export let minWidth = 200;

  /** Maximum width in pixels, when `resizable` is `true`. */
  export let maxWidth = 480;

  /** Specify the ARIA label for the resize handle. */
  export let resizeHandleLabel = "Resize side navigation";

  /**
   * Specify the delay in milliseconds before hovering the resize handle
   * highlights it and shows the resize cursor.
   * Has no effect unless `resizable` is `true`.
   */
  export let resizeEnterDelayMs = SEPARATOR_HOVER_DELAY_MS;

  /**
   * Specify the delay in milliseconds before the rail expands on hover.
   * Has no effect unless `rail` is `true` and `railTrigger` is `"hover"`.
   */
  export let enterDelayMs = 100;

  /**
   * Specify the delay in milliseconds before the hover-expanded rail
   * collapses once the pointer leaves it.
   * Has no effect unless `rail` is `true` and `railTrigger` is `"hover"`.
   */
  export let leaveDelayMs = 0;

  import {
    createEventDispatcher,
    // eslint-disable-next-line no-restricted-imports -- the only hook the server runs after a render
    onDestroy,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { writable } from "svelte/store";
  import { SEPARATOR_HOVER_DELAY_MS } from "../constants/timing.js";
  import { focusSection } from "../utils/active-section.js";
  import {
    acquireBodyScrollLock,
    releaseBodyScrollLock,
  } from "../utils/body-scroll-lock.js";
  import { createDelayedSetter } from "../utils/delayed-setter.js";
  import { dismiss } from "../utils/dismiss.js";
  import { focusIsFree, focusQuietly } from "../utils/focus.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import {
    getLayoutDirection,
    inlineKey,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { pointerDrag } from "../utils/pointer-drag.js";
  import { scrollIntoViewWithin } from "../utils/scroll-into-view-within.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { trapFocus } from "../utils/trap-focus.js";
  import {
    EXPANSION_BREAKPOINT,
    isExpansionWidth,
  } from "./expansion-breakpoint.js";
  import { getNavStores } from "./nav-store.js";

  const {
    contentRef,
    hamburgerMenuRef,
    isHeaderNavCrowded,
    isSideNavCollapsed,
    isSideNavMobile,
    isSideNavPressRail,
    isSideNavRail,
    isSideNavShown,
    shellFocusMode,
    shellPeek,
    shouldRenderHamburgerMenu,
    sideNavWidth,
    containerWidth,
    contained,
  } = getNavStores();

  /** @param {Event} event */
  function handleEscape(event) {
    if (!dismissible || /** @type {KeyboardEvent} */ (event).key !== "Escape")
      return;
    // Escape that cancels an IME composition is not a close.
    if (isImeComposition(/** @type {KeyboardEvent} */ (event))) return;
    // A control inside the nav (a `HeaderNavMenu`) already used this Escape.
    if (event.defaultPrevented) return;
    if (peeking) {
      closeRail(true);
      return;
    }
    // Below the breakpoint the open nav traps focus, so any Escape closes
    // it. Above it the nav sits beside the page, so only Escape from the
    // nav or its menu button does.
    if (
      !$isSideNavMobile &&
      !navRef?.contains(/** @type {Node | null} */ (event.target)) &&
      event.target !== $hamburgerMenuRef
    ) {
      return;
    }
    isOpen = false;
    $hamburgerMenuRef?.focus();
  }

  /** @param {MouseEvent} event */
  function handleClick(event) {
    const coversPage = isOpen && !fixed && $isSideNavMobile;
    if (!coversPage && !$overPage) return;
    const link =
      event.target instanceof Element && event.target.closest("a[href]");
    if (!(link instanceof HTMLAnchorElement)) return;
    // The trigger of a `HeaderNavMenu` is a link that opens a menu.
    if (link.hasAttribute("aria-haspopup")) return;
    // These leave the page where it is.
    if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
    if (event.shiftKey || event.altKey || link.hasAttribute("download")) return;
    if (link.target && link.target !== "_self") return;

    if (!coversPage) {
      // `detail` is 0 for a click from the keyboard.
      closeRail(event.detail === 0);
      return;
    }

    if (!dispatch("close", null, { cancelable: true })) return;
    // The event for this change is out.
    prevIsOpen = false;
    isOpen = false;
    peeking = false;
    if (rail) collapseRailNow();
    // A router gets the click after the nav does.
    requestAnimationFrame(() => showPage(event, link));
  }

  /**
   * @param {MouseEvent} event
   * @param {HTMLAnchorElement} link
   */
  function showPage(event, link) {
    // The browser jumps to a part of this page, and Tab goes on from there.
    if (
      !event.defaultPrevented &&
      link.hash &&
      document.getElementById(decodeHash(link.hash))
    ) {
      return;
    }
    // Focus that the app moved, such as to a heading, stays.
    if ($contentRef && focusIsFree(navRef)) focusSection($contentRef);
    // A router that is still loading the page keeps the old one's scroll
    // position for the Back button, and scrolls by itself.
    if (!event.defaultPrevented || location.href === link.href) {
      const scroller = contained ? $contentRef : window;
      scroller?.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  /** @param {string} hash */
  function decodeHash(hash) {
    try {
      return decodeURIComponent(hash.slice(1));
    } catch {
      return hash.slice(1);
    }
  }

  // On a phone, `isOpen` brings the overlay and the focus trap along.
  function openRail() {
    peeking = true;
    if ($isSideNavMobile) isOpen = true;
  }

  /** @param {boolean} keepFocus */
  function closeRail(keepFocus) {
    // The rail hides the links of a menu, so focus goes to the menu itself.
    const { activeElement } = document;
    if (keepFocus && navRef?.contains(activeElement)) {
      const trigger = [
        ...navRef.querySelectorAll(
          ".bx--side-nav__items > .bx--side-nav__item > .bx--side-nav__submenu",
        ),
      ].find((node) => node.parentElement?.contains(activeElement));
      if (trigger instanceof HTMLElement && trigger !== activeElement) {
        focusQuietly(trigger);
      }
    }
    peeking = false;
    if ($isSideNavMobile) isOpen = false;
  }

  /** @param {EventTarget | null} target */
  function isOutside(target) {
    return (
      target instanceof Node &&
      !navRef?.contains(target) &&
      !$hamburgerMenuRef?.contains(target)
    );
  }

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (isOutside(event.target)) closeRail(false);
  }

  // The open nav covers the page, and with it the element that has focus.
  /** @param {FocusEvent} event */
  function handleNavFocusout(event) {
    if (peeking && isOutside(event.relatedTarget)) closeRail(false);
  }

  // `mini-units(6)` in _side-nav.scss.
  const RAIL_WIDTH_REM = 3;
  const RESIZE_KEYBOARD_STEP = 16;
  const RESIZE_KEYBOARD_LARGE_STEP = 64;

  // Rounded: `clientX` is fractional under zoom or on high-DPI displays.
  /** @param {number} value */
  function clampWidth(value) {
    return Math.round(Math.max(minWidth, Math.min(maxWidth, value)));
  }

  // `pointerDrag` captures the pointer, so the drag follows it past the
  // handle, the nav, or (in an iframe) the document, and ignores secondary
  // buttons and other pointers.
  /** @param {PointerEvent} event */
  function handleResizeStart(event) {
    resizing = true;
    resizeStartX = event.clientX;
    // In RTL the handle is on the nav's left edge, so dragging left widens it.
    resizeDirection =
      resolveLayoutDirection($layoutDirection, navRef) === "rtl" ? -1 : 1;
    resizeStartWidth = renderedWidth;
    scheduleResizeHover.cancel();
    resizeHovered = true;
    // Dragging over page text would otherwise select it as the pointer
    // crosses it; suppress selection for the duration of the drag.
    document.body.classList.add("bx--side-nav-resizing");
  }

  /** @param {PointerEvent} event */
  function handleResizeMove(event) {
    width = clampWidth(
      resizeStartWidth + resizeDirection * (event.clientX - resizeStartX),
    );
  }

  function stopResizing() {
    if (!resizing) return false;
    resizing = false;
    document.body.classList.remove("bx--side-nav-resizing");
    return true;
  }

  function endResizing() {
    if (stopResizing()) dispatchResize(resizeStartWidth);
  }

  // `bind:width` updates on every step of a drag; `resize` fires once per
  // gesture, e.g. for persisting the final width.
  /** @param {number} prevWidth */
  function dispatchResize(prevWidth) {
    const nextWidth = clampWidth(width);
    if (nextWidth !== prevWidth) dispatch("resize", { width: nextWidth });
  }

  /** @param {KeyboardEvent} event */
  function handleResizeKeydown(event) {
    const step = event.shiftKey
      ? RESIZE_KEYBOARD_LARGE_STEP
      : RESIZE_KEYBOARD_STEP;
    // ArrowRight moves the handle toward the inline end, widening the nav.
    const key = inlineKey(event.key, $layoutDirection, navRef);
    let next;
    if (key === "ArrowLeft") next = renderedWidth - step;
    else if (key === "ArrowRight") next = renderedWidth + step;
    else if (event.key === "Home") next = minWidth;
    else if (event.key === "End") next = maxWidth;
    else return;
    event.preventDefault();
    const prevWidth = renderedWidth;
    width = clampWidth(next);
    dispatchResize(prevWidth);
  }

  function handleResizeDoubleClick() {
    const prevWidth = renderedWidth;
    width = clampWidth(initialWidth);
    dispatchResize(prevWidth);
  }

  // `leaveDelayMs` is for the pointer leaving the rail, not for closing it
  // from the menu button. A transition takes its delay from the style it
  // moves to, and changing the delay later doesn't touch a running one. So
  // drop the delay, flush styles to start the collapse, then restore it.
  async function collapseRailNow() {
    skipRailLeaveDelay = true;
    await tick();
    navRef?.getBoundingClientRect();
    skipRailLeaveDelay = false;
  }

  // Touch has no hover, and a pen or mouse pass over the handle shouldn't
  // flash it.
  /** @param {PointerEvent} event */
  function handleResizeHandlePointerenter(event) {
    if (event.pointerType === "touch") return;
    scheduleResizeHover(resizeEnterDelayMs, () => {
      resizeHovered = true;
    });
  }

  function handleResizeHandlePointerleave() {
    scheduleResizeHover.cancel();
    if (!resizing) resizeHovered = false;
  }

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  /** @type {null | HTMLElement} */
  let navRef;
  /** @type {undefined | number} */
  let windowWidth;
  // A contained shell goes by its container's width.
  /** @type {undefined | number} */
  let winWidth;
  $: winWidth = contained ? $containerWidth : windowWidth;

  /** @type {import("svelte/store").Writable<number>} */
  const sharedExpansionBreakpoint = writable(expansionBreakpoint);
  /** @type {import("svelte/store").Writable<number | undefined>} */
  const sharedWinWidth = writable(undefined);
  // Whether the nav is a rail at its narrow width. The server can't measure,
  // so it goes by the props.
  const narrow = writable(rail && !isOpen);
  // Whether the nav is a press rail that shows its icons only.
  const iconsOnly = writable(rail && railTrigger === "press" && !isOpen);
  // Whether a press rail is open over the page.
  const overPage = writable(false);

  // `HeaderSideNavItems` reads these to switch at a custom `expansionBreakpoint`.
  // `SideNavMenu` reads `narrow` to leave no gap for links that a narrow rail
  // can't show. Items show a tooltip with `iconsOnly`, and a menu calls
  // `openRail` when it's pressed then.
  setContext("carbon:SideNav", {
    expansionBreakpoint: sharedExpansionBreakpoint,
    winWidth: sharedWinWidth,
    narrow,
    iconsOnly,
    overPage,
    openRail,
  });

  $: breakpoint = $isHeaderNavCrowded
    ? Number.POSITIVE_INFINITY
    : expansionBreakpoint;
  $: $sharedExpansionBreakpoint = breakpoint;
  $: $sharedWinWidth = winWidth;
  let prevIsOpen = isOpen;
  // Double-clicking the handle restores the width the side nav started at.
  const initialWidth = width;
  let resizing = false;
  let resizeStartX = 0;
  let resizeStartWidth = 0;
  let resizeDirection = 1;
  // Set once the pointer has rested on the handle for `resizeEnterDelayMs`,
  // and for the length of a drag.
  let resizeHovered = false;
  const scheduleResizeHover = createDelayedSetter();
  let skipRailLeaveDelay = false;
  // A press rail that a menu opened over the page, not the menu button.
  let peeking = false;
  /** @type {boolean | undefined} */
  let wasMobile;
  let wasOpenBesidePage = false;

  $: pressRail = rail && railTrigger === "press";
  $: $isSideNavPressRail = pressRail;
  $: if (!pressRail) peeking = false;

  $: if (prevIsOpen !== isOpen) {
    prevIsOpen = isOpen;
    if (rail && !isOpen) collapseRailNow();
    if (!isOpen || !$isSideNavMobile) peeking = false;
    dispatch(isOpen ? "open" : "close");
  }
  // Only update the collapsed store after hydration (winWidth is known).
  // During SSR, defer to Carbon CSS media queries to handle visibility
  // to avoid a flash when JS sets isOpen after hydration.
  $: if (winWidth !== undefined) {
    $isSideNavCollapsed = !isOpen;
  }
  $: $isSideNavRail = rail;
  $: $isSideNavShown = isOpen || rail;
  $: resizeEnabled = resizable && !rail;
  // Inlined rather than `clampWidth(width)` so the bounds are dependencies.
  $: renderedWidth = Math.round(Math.max(minWidth, Math.min(maxWidth, width)));
  $: $sideNavWidth = resizeEnabled ? renderedWidth : undefined;
  // The handle unmounts with `resizeEnabled`, taking its pointer capture
  // (and any `pointerup`) with it; end the drag instead of leaving it on.
  $: if (!resizeEnabled) stopResizing();
  $: wide = isExpansionWidth(winWidth, breakpoint, contained);
  $: $isSideNavMobile = winWidth !== undefined && !wide && !fixed;
  // A nav kept open beside the page would cover a small one, so it closes
  // there and comes back with the width.
  $: if (
    pressRail &&
    winWidth !== undefined &&
    wasMobile !== $isSideNavMobile
  ) {
    peeking = false;
    if ($isSideNavMobile) {
      wasOpenBesidePage = isOpen;
      isOpen = false;
    } else if (wasMobile) {
      isOpen = wasOpenBesidePage;
    }
    wasMobile = $isSideNavMobile;
  }
  $: $iconsOnly = pressRail && !isOpen && !peeking;
  $: $overPage = pressRail && (peeking || (isOpen && $isSideNavMobile));
  // Escape closes the nav wherever the menu button can reopen it. Above the
  // breakpoint a rail's width follows hover and focus, not `isOpen`, and a
  // nav closed with no menu button would stay hidden.
  $: dismissible =
    peeking ||
    (isOpen &&
      !fixed &&
      ($isSideNavMobile || (!rail && $hamburgerMenuRef != null)));

  // Lock body scroll when SideNav is open on mobile (below breakpoint).
  // Only applies to non-fixed, non-rail variants. Uses the shared ref-counted
  // lock so a Modal opened concurrently is not affected by this toggle.
  // A contained nav covers its container, not the page.
  let holdsBodyLock = false;
  $: {
    const shouldLockScroll =
      isOpen && !fixed && !rail && $isSideNavMobile && !contained;
    if (shouldLockScroll && !holdsBodyLock) {
      holdsBodyLock = true;
      acquireBodyScrollLock();
    } else if (!shouldLockScroll && holdsBodyLock) {
      holdsBodyLock = false;
      releaseBodyScrollLock();
    }
  }

  let mounted = false;
  let scrolledToActiveItem = false;
  let activeItemFrame = 0;

  function scrollToActiveItem() {
    const activeItem = navRef?.querySelector('[aria-current="page"]');
    // Scroll only the nav's own list. `Element.scrollIntoView` also moves
    // Chromium's sequential focus starting point to the item, so the first
    // Tab would skip the skip link and the header.
    if (activeItem instanceof HTMLElement) {
      scrollIntoViewWithin(
        activeItem,
        ".bx--side-nav__items",
        activeItemScrollBlock,
      );
    }
  }

  // Bring the current item into view once, the first time the nav shows: on
  // mount, or when a closed nav first opens. Reading the list's layout right
  // after mount forced a layout of the whole page before the browser's own,
  // even for a closed nav with nothing to scroll, so read it in the next
  // frame instead.
  $: if (mounted && (isOpen || rail) && !scrolledToActiveItem) {
    scrolledToActiveItem = true;
    activeItemFrame = requestAnimationFrame(scrollToActiveItem);
  }

  // A rail widens on `:hover` and `:focus-within` after a CSS delay, so only
  // its width tells which state it is in. A press rail knows.
  /** @type {undefined | (() => void)} */
  let stopObservingRail;

  /** @param {boolean} isRail */
  function observeRail(isRail) {
    stopObservingRail?.();
    stopObservingRail = undefined;
    if (isRail && navRef && typeof ResizeObserver !== "undefined") {
      stopObservingRail = observeResize(navRef, updateNarrow);
    } else if (!pressRail) {
      narrow.set(false);
    }
  }

  function updateNarrow() {
    const width = navRef?.offsetWidth ?? 0;
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );
    narrow.set(width > 0 && width <= RAIL_WIDTH_REM * rem + 1);
  }

  $: if (mounted) observeRail(rail && !pressRail);
  $: if (pressRail) $narrow = $iconsOnly;

  onMount(() => {
    shouldRenderHamburgerMenu.set(!fixed);
    mounted = true;
    return () => {
      cancelAnimationFrame(activeItemFrame);
      stopObservingRail?.();
      if (holdsBodyLock) {
        holdsBodyLock = false;
        releaseBodyScrollLock();
      }
      scheduleResizeHover.cancel();
      stopResizing();
    };
  });

  // The server runs this too, once the whole page has rendered. A `Content`
  // after this nav still reads the width, and the next request starts clean.
  onDestroy(() => {
    shouldRenderHamburgerMenu.set(false);
    isSideNavMobile.set(false);
    isSideNavCollapsed.set(false);
    isSideNavRail.set(false);
    isSideNavShown.set(false);
    isSideNavPressRail.set(false);
    sideNavWidth.set(undefined);
  });
</script>

<svelte:window bind:innerWidth={windowWidth} />

{#if !fixed}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    on:click={() => {
      dispatch("click:overlay");
      // Only the pointer reaches the overlay, so focus stays put. Moving
      // it to the hamburger would ring it, which Carbon React does not.
      isOpen = false;
    }}
    class:bx--side-nav__overlay={true}
    class:bx--side-nav__overlay--mobile={$isSideNavMobile}
    class:bx--side-nav__overlay-active={isOpen && !(pressRail && wide)}
    class:bx--side-nav__overlay--focus-mode={$shellFocusMode && !$shellPeek}
  ></div>
{/if}
<nav
  bind:this={navRef}
  use:dismiss={{
    enabled: dismissible,
    type: "keydown",
    handler: handleEscape,
  }}
  use:dismiss={{
    enabled: peeking,
    type: "click",
    handler: handleOutsideClick,
  }}
  on:click={handleClick}
  on:focusout={handleNavFocusout}
  on:keydown={(event) => {
    if (isOpen && !fixed && $isSideNavMobile && event.key === "Tab") {
      trapFocus({ container: event.currentTarget, event });
    }
  }}
  aria-hidden={rail ? undefined : isOpen ? "false" : "true"}
  aria-label={ariaLabel}
  class:bx--side-nav__navigation={true}
  class:bx--side-nav={true}
  class:bx--side-nav--ux={true}
  class:bx--side-nav--expanded={pressRail
    ? isOpen || peeking
    : rail && wide
      ? false
      : isOpen}
  class:bx--side-nav--collapsed={winWidth !== undefined && !isOpen && !rail}
  class:bx--side-nav--rail={rail}
  class:bx--side-nav--rail-press={pressRail}
  class:bx--side-nav--over-page={$overPage}
  class:bx--side-nav--fixed={fixed}
  class:bx--side-nav--ui-shell-classic={theme === "classic"}
  class:bx--side-nav--border={border && !hideBorder}
  class:bx--side-nav--resizable={resizeEnabled}
  class:bx--side-nav--resizing={resizing}
  class:bx--side-nav--focus-mode={$shellFocusMode}
  class:bx--side-nav--peek={$shellFocusMode && $shellPeek}
  style:visibility={winWidth !== undefined && !isOpen && !rail
    ? "hidden"
    : undefined}
  style:--ccs-side-nav-width={resizeEnabled ? `${renderedWidth}px` : undefined}
  style:--ccs-side-nav-rail-enter-delay={rail && !pressRail
    ? `${enterDelayMs}ms`
    : undefined}
  style:--ccs-side-nav-rail-leave-delay={rail &&
  !pressRail &&
  !skipRailLeaveDelay
    ? `${leaveDelayMs}ms`
    : undefined}
  {...$$restProps}
>
  <slot />
  {#if resizeEnabled}
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
    <div
      role="separator"
      aria-orientation="vertical"
      aria-valuenow={renderedWidth}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-label={resizeHandleLabel}
      tabindex="0"
      class:bx--side-nav__resize-handle={true}
      class:bx--side-nav__resize-handle--hover={resizeHovered}
      use:pointerDrag={{
        onStart: handleResizeStart,
        onMove: handleResizeMove,
        onEnd: endResizing,
      }}
      on:keydown={handleResizeKeydown}
      on:dblclick={handleResizeDoubleClick}
      on:pointerenter={handleResizeHandlePointerenter}
      on:pointerleave={handleResizeHandlePointerleave}
    ></div>
  {/if}
</nav>
