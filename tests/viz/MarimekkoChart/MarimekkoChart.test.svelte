<script lang="ts">
  import MarimekkoChart from "carbon-components-svelte/viz/MarimekkoChart/MarimekkoChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { site: string; kind: string; cost: number | null; size?: number };

  export let options: Partial<ComponentProps<MarimekkoChart<Row>>> = {};
  export let hidden: ReadonlyArray<string | number> = [];
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { site: "Turin", kind: "Material", cost: 3000 },
    { site: "Turin", kind: "Parts", cost: 1000 },
    { site: "Ghent", kind: "Parts", cost: 4000 },
    { site: "Ghent", kind: "Material", cost: 2000 },
  ];
</script>

<MarimekkoChart
  {data}
  x="site"
  y="cost"
  series="kind"
  title="By site"
  locale="en-US"
  bind:hidden
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
/>
<output data-testid="selected">{selected ?? ""}</output>
