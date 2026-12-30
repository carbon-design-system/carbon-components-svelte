<script lang="ts">
  import Chart from "carbon-components-svelte/viz/Chart/Chart.svelte";
  import ChartBars from "carbon-components-svelte/viz/Chart/ChartBars.svelte";
  import ChartLine from "carbon-components-svelte/viz/Chart/ChartLine.svelte";
  import ChartMarker from "carbon-components-svelte/viz/Chart/ChartMarker.svelte";
  import type { ComponentProps } from "svelte";

  const day = (date: number) => new Date(2026, 11, date);

  export let marker: Partial<ComponentProps<ChartMarker>> | null = {};
  export let from = 14;
  export let to = 16;
  export let bars = false;
  export let options: Partial<ComponentProps<Chart>> = {};
</script>

<Chart
  data={[10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((date) => ({
    date: day(date),
    orders: date * 3,
  }))}
  x="date"
  y="orders"
  title="Orders"
  width={600}
  height={240}
  margin={{ left: 50, right: 50 }}
  locale="en-US"
  {...options}
>
  {#if bars}
    <ChartBars />
  {:else}
    <ChartLine />
  {/if}
  {#if marker}
    <ChartMarker
      x={day(from)}
      to={day(to)}
      label="Outage"
      data-testid="marker"
      {...marker}
    />
  {/if}
</Chart>
