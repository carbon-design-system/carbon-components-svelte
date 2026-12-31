<script lang="ts">
  import StateTimeline from "carbon-components-svelte/viz/StateTimeline/StateTimeline.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { machine: string; state: string; from: string; to: string };

  export let data: ReadonlyArray<Row> = [
    { machine: "Press", state: "On", from: "06:00", to: "14:00" },
    { machine: "Press", state: "Off", from: "14:00", to: "16:30" },
    { machine: "Welder", state: "On", from: "07:00", to: "18:00" },
  ].map((row) => ({
    ...row,
    from: `2026-12-14T${row.from}Z`,
    to: `2026-12-14T${row.to}Z`,
  }));
  export let options: Partial<ComponentProps<StateTimeline<Row>>> = {};
  export let selected: string | null = null;
  export let withCell = false;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
</script>

<StateTimeline
  {data}
  row="machine"
  state="state"
  start="from"
  end="to"
  states={{ On: "success", Off: "error" }}
  title="Machines"
  rowHeader="Machine"
  locale="en-US"
  utc
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
>
  <svelte:fragment slot="cell" let:row let:column let:formattedValue>
    {#if withCell}
      <span data-testid="cell">{row} {column.key} {formattedValue}</span>
    {:else}
      {formattedValue}
    {/if}
  </svelte:fragment>
</StateTimeline>
<output>{selected ?? ""}</output>
