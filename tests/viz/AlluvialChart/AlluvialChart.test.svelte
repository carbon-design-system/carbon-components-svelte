<script lang="ts">
  import { AlluvialChart } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<AlluvialChart>> = {};
  export let onhover: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};

  const data = [
    { from: "Customer", to: "Seal", n: 6 },
    { from: "Installer", to: "Seal", n: 3 },
    { from: "Seal", to: "Repaired", n: 9 },
  ];
  let selected: string | null = null;
</script>

<AlluvialChart
  {data}
  source="from"
  target="to"
  value="n"
  title="Claims"
  bind:selected
  {...options}
  on:hover={(event) => onhover(event.detail)}
  on:select={(event) => onselect(event.detail)}
/>
<span data-testid="selected">{selected ?? ""}</span>
