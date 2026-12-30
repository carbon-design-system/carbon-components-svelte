<script>
  /** @restProps {span} */

  /**
   * Specify the series to read. Defaults to the first one that shows.
   * @type {string | number | undefined}
   */
  export let series = undefined;

  /** Specify the text for an x without a value */
  export let emptyText = "–";

  import { getContext } from "svelte";
  import { CHART_CONTEXT } from "./context.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, hover, state } = getContext(CHART_CONTEXT);

  $: group = $groups.find((item) =>
    series === undefined
      ? !item.hidden && item.ghost === undefined
      : item.key === series,
  );
  $: value = $hover
    ? $hover.points.find((point) => point.series === group?.key)?.y
    : latest(group?.ys ?? []);
  $: format = group?.axis === "y2" ? $scales.y2Value : $scales.yValue;

  /** @param {number[]} values */
  function latest(values) {
    let i = values.length - 1;
    while (i >= 0 && !Number.isFinite(values[i])) i--;
    return values[i];
  }
</script>

{#if group && $state === "ready"}
  <span
    class:bx--viz-chart-readout={true}
    class:bx--viz-chart-readout--active={$hover !== null}
    {...$$restProps}
  >
    {value === undefined ? emptyText : format(value)}
  </span>
{/if}
