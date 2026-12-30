<script lang="ts">
  import { ChordDiagram } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<ChordDiagram>> = {};
  export let onhover: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};

  const data = [
    { from: "Turin", to: "Lyon", n: 6 },
    { from: "Lyon", to: "Turin", n: 3 },
    { from: "Lyon", to: "Porto", n: 1 },
  ];
  let selected: string | null = null;
</script>

<ChordDiagram
  {data}
  source="from"
  target="to"
  value="n"
  title="Pallets"
  bind:selected
  {...options}
  on:hover={(event) => onhover(event.detail)}
  on:select={(event) => onselect(event.detail)}
/>
<span data-testid="selected">{selected ?? ""}</span>
