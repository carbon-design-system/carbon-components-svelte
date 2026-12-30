<script lang="ts">
  import { UpSetPlot } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<UpSetPlot>> = {};
  export let onhover: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};

  const data = [
    { why: ["customs"] },
    { why: ["customs"] },
    { why: ["customs"] },
    { why: ["customs", "weather"] },
    { why: ["weather", "customs"] },
    { why: ["packing", "weather", "customs"] },
  ];
  const sets = [
    { id: "customs", label: "Customs" },
    { id: "weather", label: "Weather" },
    { id: "packing", label: "Packed late" },
  ];
  export let selected: string | null = null;
</script>

<UpSetPlot
  {data}
  {sets}
  membership="why"
  title="Late"
  bind:selected
  {...options}
  on:hover={(event) => onhover(event.detail)}
  on:select={(event) => onselect(event.detail)}
/>
<span data-testid="selected">{selected ?? ""}</span>
