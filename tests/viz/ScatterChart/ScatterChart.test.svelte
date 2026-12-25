<script lang="ts">
  import ScatterChart from "carbon-components-svelte/viz/ScatterChart/ScatterChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = {
    cpu: number;
    latency: number | null;
    tier: string;
    cost: number;
  };

  export let data: ReadonlyArray<Row> = [
    { cpu: 50, latency: 300, tier: "a", cost: 20 },
    { cpu: 10, latency: 100, tier: "a", cost: 5 },
    { cpu: 70, latency: null, tier: "a", cost: 5 },
    { cpu: 90, latency: 200, tier: "b", cost: 80 },
    { cpu: 30, latency: 250, tier: "b", cost: 40 },
  ];
  export let options: Partial<ComponentProps<ScatterChart<Row>>> = {};
  export let selected: ComponentProps<ScatterChart<Row>>["selected"] = null;
  export let onselect: (detail: unknown) => void = () => {};
</script>

<ScatterChart
  {data}
  x="cpu"
  y="latency"
  series="tier"
  title="Latency against CPU"
  width={640}
  locale="en-US"
  bind:selected
  on:select={(e) => onselect(e.detail)}
  {...options}
/>
