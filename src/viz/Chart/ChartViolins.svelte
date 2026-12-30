<script>
  /** @restProps {g} */

  /**
   * Specify the violins: a category on the x scale of the chart with its raw
   * values and its quartiles. `boxStats` finds the quartiles. Fewer than five
   * values have no shape, so they are drawn as dots.
   * @type {ReadonlyArray<import("./violin-geometry.js").ViolinInput>}
   */
  export let violins = [];

  /** Specify the gap around a violin, as a fraction of the slot */
  export let padding = 0.2;

  /** Specify the widest a violin may grow, in pixels */
  export let maxWidth = 96;

  /**
   * Specify how far one value reaches, in the unit of the data, or in
   * powers of ten on a log axis. A larger number draws a smoother shape,
   * and may hide a second peak. Defaults to what suits the spread and the
   * number of values.
   * @type {number | undefined}
   */
  export let bandwidth = undefined;

  /** Set to `false` to hide the quartiles and the median inside each violin */
  export let inner = true;

  import { getContext, onMount } from "svelte";
  import { hasShape } from "../utils/spread.js";
  import ChartSlotGroups from "./ChartSlotGroups.svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { extentOf, holdExtent } from "./extent.js";
  import { buildSwarms } from "./swarm-geometry.js";
  import { buildViolins } from "./violin-geometry.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { scales, includeY } = getContext(CHART_CONTEXT);

  const extent = holdExtent(includeY);
  onMount(() => () => extent.set(null));

  $: extent.set(extentOf(violins.flatMap((violin) => violin.values)));
  // Depends on the violins and the scales only, so hover never rebuilds one.
  $: shapes = [
    ...buildViolins(
      violins.filter(({ values }) => hasShape(values)),
      $scales,
      { padding, maxWidth, bandwidth },
    ),
    ...buildSwarms(
      violins.filter(({ values }) => !hasShape(values)),
      $scales,
      { padding },
    ),
  ];
  $: flipped = $scales.horizontal;
</script>

<ChartSlotGroups {shapes} {...$$restProps} let:shape let:isSelected>
  {#if shape.dots}
    {#each shape.dots as dot (dot.index)}
      <circle
        class:bx--viz-swarm__dot={true}
        cx={flipped ? dot.along : dot.across}
        cy={flipped ? dot.across : dot.along}
        r={isSelected ? shape.radius - 0.5 : shape.radius}
      />
    {/each}
  {:else}
    <path
      class:bx--viz-spread__shape={true}
      class:bx--viz-violins__body={true}
      d={shape.d}
    />
    {#if inner}
      <line
        class:bx--viz-violins__box={true}
        x1={flipped ? shape.q1 : shape.center}
        y1={flipped ? shape.center : shape.q1}
        x2={flipped ? shape.q3 : shape.center}
        y2={flipped ? shape.center : shape.q3}
      />
      {#if Number.isFinite(shape.median)}
        <circle
          class:bx--viz-violins__median={true}
          cx={flipped ? shape.median : shape.center}
          cy={flipped ? shape.center : shape.median}
          r="3"
        />
      {/if}
    {/if}
  {/if}
</ChartSlotGroups>
