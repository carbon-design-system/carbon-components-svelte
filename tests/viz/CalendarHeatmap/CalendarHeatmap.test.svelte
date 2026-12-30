<script lang="ts">
  import CalendarHeatmap from "carbon-components-svelte/viz/CalendarHeatmap/CalendarHeatmap.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { day: string; parts: number };

  export let data: ReadonlyArray<Row> = [
    { day: "2026-03-02", parts: 1200 },
    { day: "2026-03-02", parts: 300 },
    { day: "2026-03-04", parts: 900 },
  ];
  export let options: Partial<ComponentProps<CalendarHeatmap<Row>>> = {};
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
</script>

<CalendarHeatmap
  {data}
  date="day"
  value="parts"
  title="Parts"
  locale="en-US"
  bind:selected
  on:select={(e) => onselect(e.detail)}
  {...options}
/>
<output>{selected ?? ""}</output>
