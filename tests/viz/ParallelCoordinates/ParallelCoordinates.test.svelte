<script lang="ts">
  import { ParallelCoordinates } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<ParallelCoordinates>> = {};
  export let brushes: Record<string, [number, number]> = {};
  export let onhover: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};
  export let onbrush: (detail: unknown) => void = () => {};

  const data = [
    { carrier: "Halden", kind: "Road", price: 18, days: 2 },
    { carrier: "Alpina", kind: "Rail", price: 12, days: 5 },
    { carrier: "Boreal", kind: "Sea", price: 2, days: 9 },
    { carrier: "Skagen", kind: "Sea", price: 4, days: null },
  ];
  let selected: number | null = null;
</script>

<ParallelCoordinates
  {data}
  label="carrier"
  series="kind"
  dimensions={[
    { key: "price", label: "Price", domain: [0, 20] },
    { key: "days", label: "Days", domain: [0, 10] },
  ]}
  title="Carriers"
  bind:selected
  bind:brushes
  {...options}
  on:hover={(event) => onhover(event.detail)}
  on:select={(event) => onselect(event.detail)}
  on:brush={(event) => onbrush(event.detail)}
/>
<span data-testid="selected">{selected ?? ""}</span>
