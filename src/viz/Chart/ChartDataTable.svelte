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
    ranges,
    scales,
    title,
    xHeader: chartXHeader,
  } = getContext(CHART_CONTEXT);

  $: table = buildTableRows($groups);
  // A series on the secondary axis is written in that axis's format.
  $: secondaryKeys = new Set(
    $groups.filter((group) => group.axis === "y2").map((group) => group.key),
  );
  // By x, as a row of the table has no index.
  $: rangeAt = new Map(
    $groups.flatMap((group) =>
      Array.from(group.xs, (x, i) => [
        `${group.key}:${x}`,
        $ranges.get(`${group.key}:${i}`),
      ]),
    ),
  );

  /**
   * @param {number} value
   * @param {(value: number) => string} write
   * @param {import("./context.js").ChartRange | undefined} range
   */
  function writeCell(value, write, range) {
    return range
      ? `${write(value)} (${range.write(write(range.low), write(range.high))})`
      : write(value);
  }
</script>

<ChartTableView
  label={$title ? `${$title}, ${label}` : label}
  columns={[xHeader ?? $chartXHeader, ...table.series]}
  rows={table.rows.map(({ x, values }) => ({
    key: x,
    name: $scales.xLabel(x),
    cells: values.map((value, i) =>
      value !== undefined && Number.isFinite(value)
        ? writeCell(
            value,
            secondaryKeys.has(table.series[i])
              ? $scales.y2Value
              : $scales.yValue,
            rangeAt.get(`${table.series[i]}:${x}`),
          )
        : emptyText,
    ),
  }))}
  {...$$restProps}
/>
