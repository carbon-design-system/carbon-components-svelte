<script lang="ts">
  import Chart from "carbon-components-svelte/viz/Chart/Chart.svelte";
  import ChartAxis from "carbon-components-svelte/viz/Chart/ChartAxis.svelte";
  import ChartBrush from "carbon-components-svelte/viz/Chart/ChartBrush.svelte";
  import ChartPoints from "carbon-components-svelte/viz/Chart/ChartPoints.svelte";
  import ChartZoomBar from "carbon-components-svelte/viz/Chart/ChartZoomBar.svelte";

  export let xs: ReadonlyArray<number> = [-5, 0, 1, 10, 100, 1000, 10_000];
  export let view: "chart" | "table" = "chart";
  export let zoom: [number | Date, number | Date] | null = null;
  export let brush: [number | Date, number | Date] | null = null;

  $: data = xs.map((size, i) => ({ size, time: i + 1 }));
</script>

<Chart
  {data}
  x="size"
  y="time"
  xScale="log"
  title="Time by size"
  width={640}
  locale="en-US"
  zoomable
  {view}
  bind:zoom
  bind:brush
>
  <ChartAxis position="bottom" data-testid="sizes" />
  <ChartPoints />
  <ChartBrush startLabel="From size" endLabel="To size" />
  <ChartZoomBar slot="zoom" startLabel="Zoom start" endLabel="Zoom end" />
</Chart>

<output data-testid="zoom">{zoom ?? ""}</output>
<output data-testid="brush">{brush ?? ""}</output>
