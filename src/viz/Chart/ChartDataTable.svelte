<script>
  /** @restProps {div} */

  /**
   * Override the header of the x column.
   * Defaults to the chart's `xHeader`.
   * @type {string | undefined}
   */
  export let xHeader = undefined;

  /** Specify the word a screen reader hears for the table, after the chart's title */
  export let label = "data table";

  /** Specify the text shown in place of a missing value */
  export let emptyText = "–";

  import { getContext } from "svelte";
  import ChartTableView from "./ChartTableView.svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { buildTableRows } from "./table-rows.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const {
    groups,
    scales,
    title,
    xHeader: chartXHeader,
  } = getContext(CHART_CONTEXT);

  $: table = buildTableRows($groups);
  // A series on the secondary axis is written in that axis's format.
  $: secondaryKeys = new Set(
    $groups.filter((group) => group.axis === "y2").map((group) => group.key),
  );
</script>

<ChartTableView
  label={$title ? `${$title}, ${label}` : label}
  columns={[xHeader ?? $chartXHeader, ...table.series]}
  rows={table.rows.map(({ x, values }) => ({
    key: x,
    name: $scales.xLabel(x),
    cells: values.map((value, i) =>
      value !== undefined && Number.isFinite(value)
        ? (secondaryKeys.has(table.series[i])
            ? $scales.y2Value
            : $scales.yValue)(value)
        : emptyText,
    ),
  }))}
  {...$$restProps}
/>
