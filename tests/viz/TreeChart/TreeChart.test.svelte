<script lang="ts">
  import TreeChart from "carbon-components-svelte/viz/TreeChart/TreeChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { id: string; up: string | null; name: string };

  export let options: Partial<ComponentProps<TreeChart<Row>>> = {};
  export let collapsed: ReadonlyArray<string | number> = [];
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
  export let ontoggle: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { id: "p", up: null, name: "Pump" },
    { id: "d", up: "p", name: "Drive" },
    { id: "m", up: "d", name: "Motor" },
    { id: "c", up: "d", name: "Coupling" },
    { id: "w", up: "p", name: "Wheel" },
  ];
</script>

<TreeChart
  {data}
  id="id"
  parent="up"
  label="name"
  title="Parts"
  bind:collapsed
  bind:selected
  on:hover={(e) => onhover(e.detail)}
  on:select={(e) => onselect(e.detail)}
  on:toggle={(e) => ontoggle(e.detail)}
  {...options}
/>
<output data-testid="collapsed">{collapsed.join(" ")}</output>
<output data-testid="selected">{selected ?? ""}</output>
