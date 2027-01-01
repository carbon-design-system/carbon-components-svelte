<script lang="ts">
  import {
    Chart,
    ChartAxis,
    ChartBars,
    ChartContours,
    ChartErrorBars,
    ChartHexbin,
    ChartPoints,
    ChartQuadrants,
    ChartToolbar,
    ChartTooltip,
    ChartTrend,
    ChartViolins,
  } from "carbon-components-svelte/viz";

  type Row = { x: number; y: number };

  export let kind:
    "contours" | "errors" | "hexbin" | "quadrants" | "trend" | "violins";
  export let data: ReadonlyArray<Row> = [
    { x: 20, y: 20 },
    { x: 20.1, y: 20.1 },
    { x: 20.2, y: 20.2 },
    { x: 80, y: 80 },
  ];
  export let options: Record<string, unknown> = {};
  export let view: "chart" | "table" = "chart";
  export let xScale: "linear" | "log" = "linear";
  export let yScale: "linear" | "log" = "linear";
</script>

<Chart
  {data}
  x="x"
  y="y"
  title="Spread"
  {view}
  {xScale}
  {yScale}
  width={640}
  locale="en-US"
  band={kind === "errors" || kind === "violins"}
>
  <ChartAxis position="left" />
  {#if kind === "contours"}
    <ChartContours {...options} />
  {:else if kind === "errors"}
    <ChartBars />
    <ChartErrorBars {...options} />
  {:else if kind === "hexbin"}
    <ChartHexbin {...options} />
  {:else if kind === "quadrants"}
    <ChartPoints labels="auto" label={() => "Point"} />
    <ChartQuadrants x={50} y={50} {...options} />
  {:else if kind === "trend"}
    <ChartTrend {...options} />
  {:else}
    <ChartViolins
      violins={[{ x: 20, values: [1, 300], q1: 1, median: 2, q3: 300 }]}
    />
  {/if}
  <svelte:fragment slot="toolbar"><ChartToolbar copy /></svelte:fragment>
  <svelte:fragment slot="tooltip"><ChartTooltip /></svelte:fragment>
</Chart>
