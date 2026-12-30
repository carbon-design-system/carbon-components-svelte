<script>
  /**
   * @internal
   * The rows of a waterfall's tooltip: what the step changes, and the total
   * after it.
   */

  /**
   * Specify the categories drawn as subtotals.
   * @type {ReadonlyArray<string>}
   */
  export let totals = [];

  /**
   * Specify which direction is good.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /** Specify the label of what a step changes */
  export let changeLabel = "Change";

  /** Specify the label of the running total */
  export let totalLabel = "Total";

  import { getContext } from "svelte";
  import ChartTooltipRow from "./ChartTooltipRow.svelte";
  import { CHART_CONTEXT } from "./context.js";
  import {
    buildWaterfall,
    stepColors,
    writeStep,
  } from "./waterfall-geometry.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, hover, highlight } = getContext(CHART_CONTEXT);

  $: bars = buildWaterfall($groups, $scales, { totals }).bars;
  $: colors = stepColors(bars, $scales.categories, {
    positive,
    highlight: $highlight,
  });
  $: bar = bars.find(({ slot }) => slot === $hover?.x);
</script>

{#if bar}
  {#if bar.kind !== "total"}
    <ChartTooltipRow
      color={colors.get(bar.key)}
      label={changeLabel}
      value={writeStep(bar.value, $scales.yValue, { signed: true })}
    />
  {/if}
  <ChartTooltipRow
    color={bar.kind === "total" ? colors.get(bar.key) : ""}
    indent
    label={totalLabel}
    value={writeStep(bar.to, $scales.yValue)}
  />
{/if}
