<script lang="ts">
  import { EventTimeline } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  type Row = { kind?: string; machine?: string; time: string; text: string };

  export let data: ReadonlyArray<Row> = [
    ["Alarm", "Press", "06:00", "Too hot"],
    ["Repair", "Press", "12:00", "New hose"],
    ["Alarm", "Welder", "16:00", "Pressure low"],
    ["Alarm", "Welder", "16:05", "Stopped"],
    ["Repair", "Welder", "18:00", "New valve"],
  ].map(([kind, machine, time, text]) => ({
    kind,
    machine,
    time: `2026-12-14T${time}Z`,
    text,
  }));
  export let options: Partial<ComponentProps<EventTimeline<Row>>> = {};
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
</script>

<EventTimeline
  {data}
  at="time"
  kind="kind"
  label="text"
  kinds={{ Repair: "success", Alarm: "error" }}
  title="Events"
  locale="en-US"
  utc
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
/>
<output>{selected ?? ""}</output>
