<script>
  /** @restProps {g} */

  /**
   * Specify the x value of the upright line.
   * @type {number | Date}
   */
  export let x;

  /**
   * Specify the y value of the level line.
   * @type {number}
   */
  export let y;

  /**
   * Specify the names, as you read: top left, top right, bottom left, bottom
   * right. An empty name is left out.
   * @type {readonly [string, string, string, string]}
   */
  export let names = ["", "", "", ""];

  import { getContext, onMount } from "svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { extentOf, holdExtent } from "./extent.js";
  import { labelWidth } from "./label-layout.js";
  import { plotPoints } from "./plot-points.js";
  import { placeQuadrantNames } from "./quadrant-names.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, clip, includeY, keepClear } =
    getContext(CHART_CONTEXT);

  const extent = holdExtent(includeY);
  const key = {};
  onMount(() => () => {
    extent.set(null);
    keepClear(key, []);
  });

  $: extent.set(extentOf([y]));
  $: plot = $scales.plot;
  $: along = $scales.x.map(Number(x));
  $: across = $scales.y.map(y);
  $: at = $scales.horizontal
    ? { x: across, y: along }
    : { x: along, y: across };
  $: placed = placeQuadrantNames(names, {
    plot,
    at,
    points: plotPoints($groups, $scales),
    widthOf: (name) => labelWidth(name, 7),
  });
  $: keepClear(
    key,
    placed.map(({ box }) => box),
  );
</script>

<g clip-path={$clip} aria-hidden="true" {...$$restProps}>
  <path
    class:bx--viz-quadrants__line={true}
    d="M{at.x},{plot.y0}V{plot.y1}M{plot.x0},{at.y}H{plot.x1}"
  />
  {#each placed as name (name.corner)}
    <text
      class:bx--viz-labels__label={true}
      class:bx--viz-labels__label--strong={true}
      class:bx--viz-quadrants__name--over={name.covers}
      x={name.x}
      y={name.y}
      text-anchor={name.anchor}
    >
      {name.text}
    </text>
  {/each}
</g>
