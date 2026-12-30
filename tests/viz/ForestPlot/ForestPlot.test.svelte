<script lang="ts">
  import ForestPlot from "carbon-components-svelte/viz/ForestPlot/ForestPlot.svelte";
  import type { ComponentProps } from "svelte";

  type Row = {
    trial: string;
    change: number | null;
    lo: number | null;
    hi: number | null;
    parts: number;
  };

  export let data: ReadonlyArray<Row> = [
    { trial: "Seals", change: -2.4, lo: -3.1, hi: -2, parts: 400 },
    { trial: "Stroke", change: -0.9, lo: -2, hi: 0.2, parts: 100 },
    { trial: "Feed", change: 1, lo: null, hi: null, parts: 1200 },
    { trial: "Not run", change: null, lo: null, hi: null, parts: 0 },
  ];
  export let options: Partial<ComponentProps<ForestPlot<Row>>> = {};
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
</script>

<ForestPlot
  {data}
  label="trial"
  estimate="change"
  lo="lo"
  hi="hi"
  nullValue={0}
  title="Trials"
  locale="en-US"
  bind:selected
  on:select={(e) => onselect(e.detail)}
  {...options}
/>
<output>{selected ?? ""}</output>
