<script lang="ts">
  import { ArcDiagram } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<ArcDiagram>> = {};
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

<ArcDiagram
  {nodes}
  {links}
  id="id"
  label="name"
  group="area"
  source="from"
  target="to"
  value="n"
  directed
  title="Line"
  bind:selected
  {...options}
  on:hover={(event) => onhover(event.detail)}
  on:select={(event) => onselect(event.detail)}
/>
<span data-testid="selected">{selected ?? ""}</span>
