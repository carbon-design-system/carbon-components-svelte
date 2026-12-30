<script lang="ts">
  import { StatusGrid } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  type Machine = { id: number; name: string; site?: string; state?: string };

  export let data: ReadonlyArray<Machine> = [
    { id: 1, name: "Press 1", site: "Turin", state: "Running" },
    { id: 2, name: "Press 2", site: "Porto", state: "Stopped" },
    { id: 3, name: "Press 3", site: "Turin", state: "Running" },
    { id: 4, name: "Press 4", site: "Porto", state: "Slow" },
  ];
  export let options: Partial<ComponentProps<StatusGrid<Machine>>> = {};
  export let selected: string | number | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
</script>

<StatusGrid
  {data}
  id="id"
  label="name"
  state="state"
  group="site"
  states={{ Running: "success", Waiting: "neutral", Stopped: "error" }}
  title="Machines"
  locale="en-US"
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
/>
<output>{selected ?? ""}</output>
