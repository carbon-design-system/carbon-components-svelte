<script>
  /** Specify the id for the main element */
  export let id = "main-content";

  import {
    isSideNavCollapsed,
    isSideNavMobile,
    isSideNavRail,
    shellImmersive,
    sideNavWidth,
  } from "./nav-store.js";

  /**
   * By default, the `SideNav` applies an inline-start margin of `3rem` to
   * `Content` if it's a sibling component (e.g., .bx--side-nav ~ .bx--content).
   * It is the left margin, or the right one under `dir="rtl"`.
   *
   * Unset the margin if `SideNav` is not the `rail` variant and:
   * - it's collapsed, OR
   * - it overlays content on mobile (below the breakpoint)
   *
   * The rail stays visible on mobile, so keep its `3rem` margin there.
   * Pin it so an expanded rail overlays content instead of pushing it.
   *
   * In focus mode (`Header`'s `immersive`) the side nav moves off-screen
   * and slides back over the content, so the content starts at the edge.
   */
  $: marginInlineStart = $shellImmersive
    ? 0
    : $isSideNavRail
      ? $isSideNavMobile
        ? "3rem"
        : undefined
      : $isSideNavCollapsed || $isSideNavMobile
        ? 0
        : undefined;

  // A resizable `SideNav` shares its width so the CSS margin can follow it;
  // custom properties don't inherit across siblings.
  $: sideNavWidthStyle =
    $sideNavWidth === undefined ? undefined : `${$sideNavWidth}px`;
</script>

<main
  {id}
  class:bx--content={true}
  class:bx--content--immersive={$shellImmersive}
  style:margin-inline-start={marginInlineStart}
  style:--ccs-side-nav-width={sideNavWidthStyle}
  {...$$restProps}
>
  <slot />
</main>
