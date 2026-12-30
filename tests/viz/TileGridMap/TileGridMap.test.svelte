<script lang="ts">
  import TileGridMap from "carbon-components-svelte/viz/TileGridMap/TileGridMap.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { state: string; orders: number | null };

  export let options: Partial<ComponentProps<TileGridMap<Row>>> = {};
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { state: "CA", orders: 400 },
    { state: "CA", orders: 500 },
    { state: "TX", orders: 300 },
    { state: "NY", orders: 100 },
  ];
</script>

<TileGridMap
  {data}
  region="state"
  value="orders"
  title="Orders"
  bind:selected
  on:select={(e) => onselect(e.detail)}
  {...options}
/>
<output data-testid="selected">{selected ?? ""}</output>
