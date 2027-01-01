<script>
  /** @restProps {g} */

  /** Specify the gap between neighboring bins, in pixels */
  export let gap = 1;

  import { getContext } from "svelte";
  import { buildBins } from "./bin-geometry.js";
  import { CHART_CONTEXT } from "./context.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, hover, clip, selectedKeys, emphasis } =
    getContext(CHART_CONTEXT);

  // Depends on groups and scales only, so hover never rebuilds a bin.
  $: bins = buildBins($groups, $scales, { gap });
  $: hoveredXs = new Map(
    $hover?.points.map((point) => [point.series, point.x]),
  );
</script>

<g clip-path={$clip} class:bx--viz-bars={true} {...$$restProps}>
  {#each bins as bin (bin.key)}
    <rect
      class:bx--viz-bars__bar={true}
      class:bx--viz-bars__bar--dimmed={($hover !== null &&
        hoveredXs.get(bin.series) !== bin.at) ||
        ($emphasis !== null && $emphasis !== bin.series)}
      class:bx--viz-bars__bar--selected={$selectedKeys.has(bin.key)}
      class:bx--viz-bars__bar--top={true}
      class:bx--viz-bars__bar--bin={true}
      x={bin.x}
      y={bin.y}
      width={bin.width}
      height={bin.height}
      style:--bx-viz-color={bin.color}
    />
  {/each}
</g>
