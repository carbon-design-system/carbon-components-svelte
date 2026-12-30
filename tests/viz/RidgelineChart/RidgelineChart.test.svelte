<script lang="ts">
  import RidgelineChart from "carbon-components-svelte/viz/RidgelineChart/RidgelineChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { week: string; seconds: number | null };

  export let data: ReadonlyArray<Row> = [
    ...[40, 41, 41, 42, 44].map((seconds) => ({ week: "W1", seconds })),
    { week: "W2", seconds: null },
    ...[38.5, 39, 39, 40].map((seconds) => ({ week: "W3", seconds })),
  ];
  export let options: Partial<ComponentProps<RidgelineChart<Row>>> = {};
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
</script>

<RidgelineChart
  {data}
  x="seconds"
  series="week"
  title="Cycle time"
  locale="en-US"
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
/>
<output>{selected ?? ""}</output>
