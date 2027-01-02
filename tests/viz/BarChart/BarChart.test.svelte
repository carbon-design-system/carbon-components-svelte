<script lang="ts">
  import BarChart from "carbon-components-svelte/viz/BarChart/BarChart.svelte";
  import ChartThreshold from "carbon-components-svelte/viz/Chart/ChartThreshold.svelte";

  type Row = { quarter: string | Date; product: string; revenue: number };

  export let data: ReadonlyArray<Row> = [
    { quarter: "Q1", product: "a", revenue: 10 },
    { quarter: "Q2", product: "a", revenue: 20 },
    { quarter: "Q3", product: "a", revenue: 30 },
    { quarter: "Q1", product: "b", revenue: 30 },
    { quarter: "Q2", product: "b", revenue: 40 },
    { quarter: "Q3", product: "b", revenue: 50 },
  ];
  export let mode: "grouped" | "stacked" | "normalized" = "grouped";
  export let orientation: "vertical" | "horizontal" = "vertical";
  export let hidden: ReadonlyArray<string | number> = [];
  export let onselect: (detail: unknown) => void = () => {};
  export let width = 640;
  export let yScale: "linear" | "log" = "linear";
  export let labels: "none" | "auto" | "outside" | "inside" = "none";
  export let error = false;
  export let highlight: ReadonlyArray<string> | undefined = undefined;
  export let colors: Record<string, `cat-${string}`> | undefined = undefined;
  export let transition = false;
  export let yFormat: Intl.NumberFormatOptions | undefined = undefined;
  export let view: "chart" | "table" = "chart";
  export let goal: number | undefined = undefined;
  export let compare: { period: number } | null = null;
  export let selected: { series: string; index: number } | null = null;
</script>

<BarChart
  {data}
  x="quarter"
  y="revenue"
  series="product"
  title="Revenue by quarter"
  {width}
  locale="en-US"
  {mode}
  {compare}
  {orientation}
  {yScale}
  {labels}
  {error}
  {highlight}
  {colors}
  {transition}
  {yFormat}
  {view}
  xTitle="Quarter"
  yTitle="Revenue"
  bind:hidden
  {selected}
  on:select={(e) => onselect(e.detail)}
>
  {#if goal !== undefined}
    <ChartThreshold y={goal} label="Target" />
  {/if}
</BarChart>
