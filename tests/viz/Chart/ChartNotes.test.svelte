<script lang="ts">
  import Chart from "carbon-components-svelte/viz/Chart/Chart.svelte";
  import ChartAnnotations from "carbon-components-svelte/viz/Chart/ChartAnnotations.svelte";
  import ChartAnomalies from "carbon-components-svelte/viz/Chart/ChartAnomalies.svelte";
  import ChartLine from "carbon-components-svelte/viz/Chart/ChartLine.svelte";
  import ChartTooltip from "carbon-components-svelte/viz/Chart/ChartTooltip.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { minute: number; ms: number; host: string };

  export let hosts: ReadonlyArray<string> = ["web"];
  export let items: ComponentProps<ChartAnnotations>["items"] | null = null;
  export let when: ((row: Row) => boolean) | null = null;

  $: data = hosts.flatMap((host, h) =>
    [40, 41, 60, 42, 43, 44, 45].map((ms, minute) => ({
      minute,
      ms: ms + h,
      host,
    })),
  );
</script>

<Chart
  {data}
  x="minute"
  y="ms"
  series={hosts.length > 1 ? "host" : undefined}
  title="Latency"
  width={600}
  height={240}
>
  {#if items}
    <ChartAnnotations {items} data-testid="annotations" />
  {/if}
  {#if when}
    <ChartAnomalies {when} data-testid="anomalies" />
  {/if}
  <ChartLine />
  <svelte:fragment slot="tooltip"><ChartTooltip /></svelte:fragment>
</Chart>
