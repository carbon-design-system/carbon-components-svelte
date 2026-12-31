<script>
  /**
   * @restProps {div}
   * @slot {{}} - The shell: `Header`, `SideNav` and `Content`, as at the top of a page.
   */

  /**
   * Specify the container's height, as a CSS length or a number of pixels.
   * The header and side nav fill it, and `Content` scrolls inside it. By
   * default the container grows with its content. Ignored while `expanded`.
   * @type {number | string | undefined}
   */
  export let height = undefined;

  /**
   * Set to `true` to expand the shell to fill the window, and back to
   * `false` to return it to the page. Its state (open nav, scroll, focus)
   * carries over, since it's the same shell.
   * @bindable writable
   */
  export let expanded = false;

  /**
   * Obtain a reference to the container element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { onMount, setContext } from "svelte";
  import { writable } from "svelte/store";
  import { BREAKPOINT_WIDTH_CONTEXT } from "../Breakpoint/breakpoint-observer.js";
  import {
    acquireBodyScrollLock,
    releaseBodyScrollLock,
  } from "../utils/body-scroll-lock.js";
  import { toCssLength } from "../utils/css-length.js";
  import { useId } from "../utils/id-scope.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { createNavStores, NAV_STORES_CONTEXT } from "./nav-store.js";

  /** @type {import("svelte/store").Writable<number | undefined>} */
  const containerWidth = writable(undefined);

  /**
   * The menus of the header end inside the container.
   * @type {number | undefined}
   */
  let innerHeight;

  // Its own nav state, so two shells on a page don't open, collapse or
  // switch to mobile together, and neither touches the page-wide stores.
  /** @type {import("./nav-store.js").NavStores} */
  const navStores = createNavStores(containerWidth, useId("content"));
  setContext(NAV_STORES_CONTEXT, navStores);

  // `Breakpoint` and `breakpointObserver` inside the shell report the
  // container's size, not the window's.
  setContext(BREAKPOINT_WIDTH_CONTEXT, containerWidth);

  onMount(() => {
    if (!ref) return;
    const unobserve = observeResize(ref, (entry) => {
      // A hidden container (a closed tab) measures 0: keep the last width
      // rather than collapsing its nav for a frame nobody sees.
      if (!entry.contentRect.width) return;
      containerWidth.set(Math.round(entry.contentRect.width));
      innerHeight = ref?.clientHeight;
    });
    return () => {
      unobserve();
      if (holdsBodyLock) releaseBodyScrollLock();
    };
  });

  // The page behind an expanded shell doesn't scroll.
  let holdsBodyLock = false;
  $: if (expanded !== holdsBodyLock) {
    holdsBodyLock = expanded;
    if (expanded) acquireBodyScrollLock();
    else releaseBodyScrollLock();
  }
</script>

<div
  bind:this={ref}
  class:bx--ui-shell-container={true}
  class:bx--ui-shell-container--expanded={expanded}
  style:height={expanded ? undefined : toCssLength(height)}
  style:--ccs-shell-height={innerHeight ? `${innerHeight}px` : undefined}
  {...$$restProps}
>
  <slot />
</div>
