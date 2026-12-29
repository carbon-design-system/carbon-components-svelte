<script>
  /**
   * @typedef {"sm" | "md" | "lg" | "xlg" | "max"} BreakpointSize
   * @typedef {320 | 672 | 1056 | 1312 | 1584} BreakpointValue
   * @event change
   * @type {object}
   * @property {BreakpointSize} size
   * @property {BreakpointValue} breakpointValue
   * @slot {{ size: BreakpointSize; sizes: Record<BreakpointSize, boolean>; }}
   */

  /**
   * Determine the current Carbon grid breakpoint size: the window's, or
   * inside a `UIShellContainer`, the container's.
   * @type {BreakpointSize | undefined}
   * @bindable readonly
   */
  export let size = undefined;

  /**
   * Carbon grid sizes as an object.
   * @type {Record<BreakpointSize, boolean>}
   * @bindable readonly
   */
  export let sizes = {
    sm: false,
    md: false,
    lg: false,
    xlg: false,
    max: false,
  };

  /**
   * Size assumed before the first measurement (SSR) and when `matchMedia`
   * is unavailable. `change` does not fire for the fallback.
   * @type {BreakpointSize | undefined}
   */
  export let fallback = undefined;

  import { createEventDispatcher } from "svelte";
  import { breakpointObserver } from "./breakpoint-observer.js";
  import { breakpoints } from "./breakpoints.js";

  const dispatch = createEventDispatcher();
  const observer = breakpointObserver();

  $: current = $observer ?? fallback;
  $: size = current;
  // From `current`, not `size`: with both bound to one object, writing
  // `sizes` would rerun this without end.
  $: sizes = {
    sm: current === "sm",
    md: current === "md",
    lg: current === "lg",
    xlg: current === "xlg",
    max: current === "max",
  };
  $: if ($observer !== undefined)
    // svelte-ignore reactive_declaration_non_reactive_property
    dispatch("change", {
      size: $observer,
      breakpointValue: breakpoints[$observer],
    });
</script>

<slot {size} {sizes} />
