<script lang="ts">
  import BeeswarmChart from "carbon-components-svelte/viz/BeeswarmChart/BeeswarmChart.svelte";
  import BoxplotChart from "carbon-components-svelte/viz/BoxplotChart/BoxplotChart.svelte";
  import ViolinPlot from "carbon-components-svelte/viz/ViolinPlot/ViolinPlot.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { service: string; ms: number | null };

  export let data: ReadonlyArray<Row> = [
    ...[10, 20, 30, 40, 50, 60, 70, 80, 91, 300].map((ms) => ({
      service: "api",
      ms,
    })),
    ...[100, 110, 120, 130, 140].map((ms) => ({ service: "web", ms })),
    { service: "web", ms: null },
    { service: "idle", ms: null },
  ];
  /** The other charts of a spread share its props. */
  export let chart: "box" | "swarm" | "violin" = "box";
  export let options: Partial<ComponentProps<BoxplotChart<Row>>> = {};
  export let onselect: (detail: unknown) => void = () => {};

  const CHARTS = {
    box: BoxplotChart,
    swarm: BeeswarmChart,
    violin: ViolinPlot,
  };
</script>

<svelte:component
  this={CHARTS[chart]}
  {data}
  x="service"
  y="ms"
  title="Latency"
  width={640}
  locale="en-US"
  {...options}
  on:select={(/** @type {CustomEvent} */ e) => onselect(e.detail)}
/>
