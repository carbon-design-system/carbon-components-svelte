<script>
  /** @restProps {g} */

  /**
   * Specify the boxes: a category on the x scale of the chart with its
   * quartiles, the ends of its whiskers, and its outliers. `boxStats` finds
   * them in the raw values.
   * @type {ReadonlyArray<import("./box-geometry.js").BoxInput>}
   */
  export let boxes = [];

  /** Specify the gap around a box, as a fraction of the slot */
  export let padding = 0.4;

  /** Specify the widest a box may grow, in pixels */
  export let maxBoxWidth = 64;

  import { getContext, onMount } from "svelte";
  import ChartSlotGroups from "./ChartSlotGroups.svelte";
  import { buildBoxes } from "./box-geometry.js";
  import { CHART_CONTEXT } from "./context.js";
  import { extentOf, holdExtent } from "./extent.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { scales, includeY } = getContext(CHART_CONTEXT);

  // Outliers lie beyond the quartiles that the chart may know about.
  const extent = holdExtent(includeY);
  onMount(() => () => extent.set(null));

  $: extent.set(
    extentOf(
      boxes.flatMap((box) => [
        box.whiskerLow,
        box.whiskerHigh,
        ...box.outliers,
      ]),
    ),
  );
  // Depends on the boxes and the scales only, so hover never rebuilds a box.
  $: shapes = buildBoxes(boxes, $scales, { padding, maxBoxWidth });
  $: flipped = $scales.horizontal;

  /**
   * A line across the slot at a value.
   * @param {number} at
   * @param {number} center
   * @param {number} half
   * @param {boolean} horizontal
   */
  function across(at, center, half, horizontal) {
    return horizontal
      ? `M${at},${center - half}V${center + half}`
      : `M${center - half},${at}H${center + half}`;
  }

  /**
   * A whisker from the box out to its cap.
   * @param {number} from
   * @param {number} to
   * @param {{ center: number; width: number }} shape
   * @param {{ horizontal: boolean; hasCap?: boolean }} options
   */
  function whisker(from, to, { center, width }, { horizontal, hasCap = true }) {
    const stem = horizontal
      ? `M${from},${center}H${to}`
      : `M${center},${from}V${to}`;
    return hasCap ? stem + across(to, center, width / 4, horizontal) : stem;
  }
</script>

<ChartSlotGroups {shapes} {...$$restProps} let:shape>
  <path
    class:bx--viz-boxes__whisker={true}
    d={whisker(shape.q1, shape.whiskerLow, shape, {
      horizontal: flipped,
      hasCap: shape.hasLowEnd,
    }) + whisker(shape.q3, shape.whiskerHigh, shape, { horizontal: flipped })}
  />
  <rect
    class:bx--viz-spread__shape={true}
    class:bx--viz-boxes__range={true}
    x={flipped ? shape.boxStart : shape.center - shape.width / 2}
    y={flipped ? shape.center - shape.width / 2 : shape.boxStart}
    width={flipped ? shape.boxLength : shape.width}
    height={flipped ? shape.width : shape.boxLength}
  />
  {#if Number.isFinite(shape.median)}
    <path
      class:bx--viz-boxes__median={true}
      d={across(shape.median, shape.center, shape.width / 2, flipped)}
    />
  {/if}
  {#each shape.outliers as at (at)}
    <circle
      class:bx--viz-boxes__outlier={true}
      cx={flipped ? at : shape.center}
      cy={flipped ? shape.center : at}
      r="3"
    />
  {/each}
</ChartSlotGroups>
