<script lang="ts">
  import HorizonChart from "carbon-components-svelte/viz/HorizonChart/HorizonChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { machine: string; time: Date | number; kw: number | null };

  const at = (hour: number) => new Date(Date.UTC(2026, 11, 14, hour));

  export let data: ReadonlyArray<Row> = [
    { machine: "Press", time: at(6), kw: 20 },
    { machine: "Press", time: at(7), kw: 80 },
    { machine: "Press", time: at(8), kw: 75 },
    { machine: "Welder", time: at(6), kw: 5 },
    { machine: "Welder", time: at(8), kw: null },
  ];
  export let options: Partial<ComponentProps<HorizonChart<Row>>> = {};
  export let selected: number | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
</script>

<HorizonChart
  {data}
  x="time"
  y="kw"
  series="machine"
  title="Power"
  locale="en-US"
  utc
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
/>
<output>{selected ?? ""}</output>
