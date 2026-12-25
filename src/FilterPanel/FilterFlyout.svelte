<script>
  /**
   * @event close
   * @property {"escape-key" | "outside-click" | "close-button" | "programmatic"} trigger
   * @slot {{ flyout: boolean }}
   * @restProps {aside}
   */

  /**
   * Set to `true` to open the flyout. It has no effect while the filters are
   * beside the list.
   * @bindable writable
   */
  export let open = false;

  /**
   * Specify the smallest breakpoint with room for the filters beside the
   * list. Set it to `"sm"` to keep them there on every screen.
   * @type {"sm" | "md" | "lg" | "xlg" | "max"}
   */
  export let breakpoint = "lg";

  /**
   * Whether the screen is too narrow, so that the page needs a button to open
   * the filters. A server doesn't know the width and renders `false`.
   * @type {boolean}
   * @bindable readonly
   */
  export let flyout = false;

  /** Specify the title of the flyout. It names the region beside the list too */
  export let title = "Filters";

  /** Specify the accessible name of the flyout's back button */
  export let backText = "Back";

  /**
   * Obtain a reference to the region beside the list. It is `null` in the
   * flyout.
   * @type {null | HTMLElement}
   * @bindable readonly
   */
  export let ref = null;

  import { onMount, setContext } from "svelte";
  import { writable } from "svelte/store";
  import { observeBreakpoint } from "../Breakpoint/breakpoint-observer.js";
  import { breakpoints } from "../Breakpoint/breakpoints.js";
  import SidePanel from "../SidePanel/SidePanel.svelte";

  const isFlyout = writable(false);
  $: $isFlyout = flyout;

  setContext("carbon:FilterFlyout", {
    isFlyout,
    close: () => {
      open = false;
    },
    // Turning a tablet builds the panel again. The new one goes on with the
    // choices that wait for Apply.
    pending: { filters: undefined, draft: undefined },
  });

  onMount(() =>
    observeBreakpoint((current) => {
      flyout = breakpoints[current] < breakpoints[breakpoint];
      if (!flyout) open = false;
    }),
  );
</script>

{#if flyout}
  <SidePanel
    bind:open
    titleText={title}
    size="sm"
    placement="start"
    includeOverlay
    hideCloseButton
    currentStep={1}
    navigationBackIconDescription={backText}
    {...$$restProps}
    class="bx--filter-flyout__panel {$$restProps.class ?? ''}"
    on:back={() => {
      open = false;
    }}
    on:close
  >
    <slot {flyout} />
  </SidePanel>
{:else}
  <aside
    bind:this={ref}
    aria-label={title}
    {...$$restProps}
    class:bx--filter-flyout={true}
    class:bx--filter-flyout--md={breakpoint === "md"}
    class:bx--filter-flyout--lg={breakpoint === "lg"}
    class:bx--filter-flyout--xlg={breakpoint === "xlg"}
    class:bx--filter-flyout--max={breakpoint === "max"}
  >
    <slot {flyout} />
  </aside>
{/if}
