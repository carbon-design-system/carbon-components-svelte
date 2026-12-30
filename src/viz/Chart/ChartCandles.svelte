<script>
  /** @restProps {g} */

  /**
   * Specify the candles: a category on the x scale of the chart with its
   * open, high, low and close.
   * @type {ReadonlyArray<import("./candle-geometry.js").CandleInput>}
   */
  export let candles = [];

  /** Specify the gap around a body, as a fraction of the slot */
  export let padding = 0.3;

  /** Specify the widest a body may grow, in pixels */
  export let maxBodyWidth = 24;

  /**
   * Set to `false` to fill a rising candle too. Then only the color tells a
   * rise from a fall.
   */
  export let hollow = true;

  /**
   * Specify the color of a rising candle.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let upColor = "success";

  /**
   * Specify the color of a falling candle.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let downColor = "error";

  import { getContext, onMount } from "svelte";
  import { CONTEXT_COLOR, contextColors } from "../utils/page-colors.js";
  import { vizColor } from "../utils/tokens.js";
  import ChartSlotGroups from "./ChartSlotGroups.svelte";
  import { buildCandles } from "./candle-geometry.js";
  import { CHART_CONTEXT } from "./context.js";
  import { extentOf, holdExtent } from "./extent.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { scales, includeY, highlight } = getContext(CHART_CONTEXT);

  // The chart may know of the closing price only, which a wick goes beyond.
  const extent = holdExtent(includeY);
  onMount(() => () => extent.set(null));

  $: extent.set(
    extentOf(candles.flatMap((candle) => [candle.low, candle.high])),
  );
  // Depends on the candles and the scales only, so hover never rebuilds one.
  $: shapes = buildCandles(candles, $scales, { padding, maxBodyWidth });
  $: flipped = $scales.horizontal;
  $: context = contextColors($scales.categories, $highlight);
</script>

<ChartSlotGroups
  {shapes}
  style="--bx-viz-up: {vizColor(upColor)}; --bx-viz-down: {vizColor(downColor)}"
  {...$$restProps}
  let:shape
>
  <g
    class:bx--viz-candle={true}
    class:bx--viz-candle--up={shape.direction > 0}
    class:bx--viz-candle--down={shape.direction < 0}
    class:bx--viz-candle--hollow={hollow && shape.direction > 0}
    style:--bx-viz-color={context[shape.key] === CONTEXT_COLOR
      ? CONTEXT_COLOR
      : undefined}
  >
    <path
      class:bx--viz-candle__wick={true}
      d={flipped
        ? `M${shape.wickLow},${shape.center}H${shape.wickHigh}`
        : `M${shape.center},${shape.wickLow}V${shape.wickHigh}`}
    />
    <rect
      class:bx--viz-candle__body={true}
      x={flipped ? shape.bodyStart : shape.center - shape.width / 2}
      y={flipped ? shape.center - shape.width / 2 : shape.bodyStart}
      width={flipped ? shape.bodyLength : shape.width}
      height={flipped ? shape.width : shape.bodyLength}
    />
  </g>
</ChartSlotGroups>
