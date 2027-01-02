<script lang="ts">
  import ChartMarker from "carbon-components-svelte/viz/Chart/ChartMarker.svelte";
  import LineChart from "carbon-components-svelte/viz/LineChart/LineChart.svelte";

  export let data = [
    { day: 0, region: "a", revenue: 40 },
    { day: 1, region: "a", revenue: 50 },
    { day: 2, region: "a", revenue: 60 },
    { day: 0, region: "b", revenue: 80 },
    { day: 1, region: "b", revenue: 70 },
    { day: 2, region: "b", revenue: 65 },
  ];
  export let series: "region" | null = "region";
  export let width: number | "auto" = 640;
  export let zero = false;
  export let grid = true;
  export let legend = true;
  export let labels: "auto" | "none" = "none";
  export let tooltip = true;
  export let curve: "linear" | "monotone" = "linear";
  export let yTitle = "";
  export let hidden: ReadonlyArray<string | number> = [];
  export let withMarker = false;
  export let forecastFrom: number | undefined = undefined;
  export let forecastLabel: string | undefined = undefined;
  export let xDomain: [number, number] | undefined = undefined;
  export let yDomain: [number, number] | undefined = undefined;
  export let compare: { period: number } | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let ontoggle: (detail: unknown) => void = () => {};
</script>

<LineChart
  {data}
  x="day"
  y="revenue"
  series={series ?? undefined}
  title="Revenue"
  {width}
  height={240}
  {zero}
  {grid}
  {legend}
  {labels}
  {tooltip}
  {curve}
  {yTitle}
  {xDomain}
  {yDomain}
  {compare}
  {forecastFrom}
  {forecastLabel}
  bind:hidden
  data-testid="chart"
  on:select={(e) => onselect(e.detail)}
  on:legend:toggle={(e) => ontoggle(e.detail)}
>
  {#if withMarker}
    <ChartMarker x={1} label="Release 4.2" />
  {/if}
</LineChart>

<output data-testid="hidden">{hidden.join(",")}</output>
