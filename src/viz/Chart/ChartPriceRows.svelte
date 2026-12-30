<script>
  /**
   * The rows of a tooltip about a period: its prices, how it changed, and what
   * was computed from the prices.
   * @type {ReadonlyArray<import("./model.js").TooltipPoint>}
   */
  export let points = [];

  /** @type {import("../utils/prices.js").Prices<any>} */
  export let prices;

  /**
   * The series with a color to tell them apart by.
   * @type {ReadonlyArray<string>}
   */
  export let colored = [];

  import ChartTooltipRow from "./ChartTooltipRow.svelte";

  $: indent = points.some((point) => isColored(point, colored));
  $: priced = points.filter((point) =>
    prices.names.includes(String(point.series)),
  );
  $: others = points.filter((point) => !priced.includes(point));

  /**
   * @param {{ series: string | number }} point
   * @param {typeof colored} names
   */
  function isColored(point, names) {
    return names.includes(String(point.series));
  }
</script>

{#each priced as point (point.series)}
  <ChartTooltipRow
    {indent}
    label={String(point.series)}
    value={prices.write(point.y)}
  />
{/each}
<ChartTooltipRow
  {indent}
  label={prices.labels.change}
  value={prices.changes.get(points[0]?.datum.x) ?? ""}
/>
{#each others as point (point.series)}
  <ChartTooltipRow
    {indent}
    color={isColored(point, colored) ? point.color : ""}
    label={String(point.series)}
    value={point.axis === "y2" ? point.value : prices.write(point.y)}
  />
{/each}
