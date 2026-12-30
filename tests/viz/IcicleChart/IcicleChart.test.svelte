<script lang="ts">
  import IcicleChart from "carbon-components-svelte/viz/IcicleChart/IcicleChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { id: string; parent: string | null; kb?: number };

  export let options: Partial<ComponentProps<IcicleChart<Row>>> = {};
  export let root: string | number | null = null;
  export let hidden: ReadonlyArray<string | number> = [];
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { id: "bundle", parent: null },
    { id: "src", parent: "bundle" },
    { id: "charts", parent: "src", kb: 410 },
    { id: "core", parent: "src", kb: 230 },
    { id: "vendor", parent: "bundle", kb: 380 },
    { id: "assets", parent: "bundle" },
    { id: "styles", parent: "assets", kb: 60 },
    { id: "images", parent: "assets", kb: 120 },
  ];
</script>

<IcicleChart
  {data}
  id="id"
  parent="parent"
  value="kb"
  title="Bundle"
  locale="en-US"
  bind:root
  bind:hidden
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
/>
<output data-testid="selected">{selected ?? ""}</output>
