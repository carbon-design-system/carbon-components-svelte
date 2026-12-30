<script>
  /** @restProps {g} */

  /**
   * Specify the swarms: a category on the x scale of the chart with its raw
   * values, one dot each.
   * @type {ReadonlyArray<import("./swarm-geometry.js").SwarmInput>}
   */
  export let swarms = [];

  /**
   * Specify the radius of a dot, in pixels. When a slot is full, the dots of
   * all swarms shrink together, to 2 at the least.
   */
  export let radius = 3;

  /** Specify the gap around a swarm, as a fraction of the slot */
  export let padding = 0.1;

  import { getContext, onMount } from "svelte";
  import ChartSlotGroups from "./ChartSlotGroups.svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { extentOf, holdExtent } from "./extent.js";
  import { buildSwarms } from "./swarm-geometry.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { scales, includeY } = getContext(CHART_CONTEXT);

  const extent = holdExtent(includeY);
  onMount(() => () => extent.set(null));

  $: extent.set(extentOf(swarms.flatMap((swarm) => swarm.values)));
  // Depends on the swarms and the scales only, so hover never places a dot.
  $: shapes = buildSwarms(swarms, $scales, { radius, padding });
  $: flipped = $scales.horizontal;
</script>

<ChartSlotGroups {shapes} {...$$restProps} let:shape let:isSelected>
  <!-- The outline lies inside the dots, so they don't grow together. -->
  {#each shape.dots as dot (dot.index)}
    <circle
      class:bx--viz-swarm__dot={true}
      cx={flipped ? dot.along : dot.across}
      cy={flipped ? dot.across : dot.along}
      r={isSelected ? shape.radius - 0.5 : shape.radius}
    />
  {/each}
</ChartSlotGroups>
