<script>
  /** Specify the id for the main element */
  export let id = "main-content";

  import { onMount, setContext } from "svelte";
  import { CONTENT_CONTEXT_KEY } from "../constants/context-keys.js";
  import {
    contentRef,
    isSideNavCollapsed,
    isSideNavMobile,
    isSideNavRail,
    shellFocusMode,
    sideNavWidth,
  } from "./nav-store.js";

  setContext(CONTENT_CONTEXT_KEY, { main: true });

  /**
   * By default, the `SideNav` applies an inline-start margin of `3rem` to
   * `Content` if it's a sibling component (e.g., .bx--side-nav ~ .bx--content).
   * It is the left margin, or the right one under `dir="rtl"`.
   *
   * Unset the margin if `SideNav` is not the `rail` variant and:
   * - it's collapsed, OR
   * - it overlays content on mobile (below the breakpoint), OR
   * - focus mode hides the side nav, which slides back over the content
   *
   * The rail stays visible on mobile, so keep its `3rem` margin there.
   * Pin it so an expanded rail overlays content instead of pushing it.
   * The custom property drops it in print, where the rail is hidden.
   */
  $: marginInlineStart = $shellFocusMode
    ? 0
    : $isSideNavRail
      ? $isSideNavMobile
        ? "var(--ccs-side-nav-rail-margin, 3rem)"
        : undefined
      : $isSideNavCollapsed || $isSideNavMobile
        ? 0
        : undefined;

  // A resizable `SideNav` shares its width so the CSS margin can follow it;
  // custom properties don't inherit across siblings.
  $: sideNavWidthStyle =
    $sideNavWidth === undefined ? undefined : `${$sideNavWidth}px`;

  /** @type {null | HTMLElement} */
  let ref = null;

  onMount(() => {
    const node = ref;
    contentRef.set(node);
    return () => {
      contentRef.update((current) => (current === node ? null : current));
    };
  });
</script>

<main
  bind:this={ref}
  {id}
  class:bx--content={true}
  class:bx--content--focus-mode={$shellFocusMode}
  style:margin-inline-start={marginInlineStart}
  style:--ccs-side-nav-width={sideNavWidthStyle}
  {...$$restProps}
>
  <slot />
</main>
