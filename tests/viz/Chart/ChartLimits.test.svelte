<script lang="ts">
  import Chart from "carbon-components-svelte/viz/Chart/Chart.svelte";
  import ChartAxis from "carbon-components-svelte/viz/Chart/ChartAxis.svelte";
  import ChartBand from "carbon-components-svelte/viz/Chart/ChartBand.svelte";
  import ChartLine from "carbon-components-svelte/viz/Chart/ChartLine.svelte";
  import ChartThreshold from "carbon-components-svelte/viz/Chart/ChartThreshold.svelte";
  import type { ComponentProps } from "svelte";

  type Row = {
    day: number;
    metric: string;
    value: number;
    lo: number | null;
    hi: number | null;
  };

  export let data: ReadonlyArray<Row> = [
    { day: 0, metric: "a", value: 10, lo: null, hi: null },
    { day: 1, metric: "a", value: 20, lo: null, hi: null },
    { day: 2, metric: "a", value: 40, lo: 30, hi: 55 },
    { day: 3, metric: "a", value: 50, lo: 35, hi: 90 },
    { day: 0, metric: "b", value: 1, lo: null, hi: null },
    { day: 3, metric: "b", value: 2, lo: null, hi: null },
  ];
  export let threshold: Partial<ComponentProps<ChartThreshold>> | null = null;
  export let band: ReadonlyArray<string> | null = null;
  export let hidden: ReadonlyArray<string | number> = [];
  export let orientation: "vertical" | "horizontal" = "vertical";
  export let yScale: "linear" | "log" = "linear";
</script>

<Chart
  {data}
  x="day"
  y="value"
  series="metric"
  secondary={["b"]}
  title="Demand"
  width={640}
  height={288}
  locale="en-US"
  {hidden}
  {orientation}
  {yScale}
>
  <ChartAxis position="left" data-testid="first" />
  <ChartAxis position="right" data-testid="second" />
  {#if band}
    <ChartBand lower="lo" upper="hi" series={band} data-testid="band" />
  {/if}
  <ChartLine />
  {#if threshold}
    <ChartThreshold
      y={70}
      label="Target"
      data-testid="threshold"
      {...threshold}
    />
  {/if}
</Chart>
