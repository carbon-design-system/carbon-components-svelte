<script lang="ts">
  import { HivePlot } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<HivePlot>> = {};
  export let onhover: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};

  const nodes = [
    { id: "cut", name: "Cutting", area: "Parts" },
    { id: "seal", name: "Sealing", area: "Assembly" },
    { id: "test", name: "Leak test", area: "Tests" },
  ];
  const links = [
    { from: "cut", to: "seal", n: 40 },
    { from: "seal", to: "test", n: 38 },
    { from: "test", to: "seal", n: 5 },
    { from: "test", to: "gone", n: 5 },
  ];
  let selected: string | null = null;
</script>

<HivePlot
  {nodes}
  {links}
  id="id"
  label="name"
  group="area"
  source="from"
  target="to"
  title="Ties"
  bind:selected
  {...options}
  on:hover={(event) => onhover(event.detail)}
  on:select={(event) => onselect(event.detail)}
/>
<span data-testid="selected">{selected ?? ""}</span>
