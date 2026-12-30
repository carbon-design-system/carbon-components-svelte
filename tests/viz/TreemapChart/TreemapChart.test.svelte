<script lang="ts">
  import TreemapChart from "carbon-components-svelte/viz/TreemapChart/TreemapChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { team: string; service: string; cost: number };

  export let options: Partial<ComponentProps<TreemapChart<Row>>> = {};
  export let root: string | null = null;
  export let hidden: ReadonlyArray<string | number> = [];
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
  export let ontoggle: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { team: "Platform", service: "Compute", cost: 4000 },
    { team: "Platform", service: "Storage", cost: 2000 },
    { team: "Data", service: "Warehouse", cost: 3500 },
    { team: "Data", service: "Warehouse", cost: 450 },
    { team: "Web", service: "Edge", cost: 50 },
  ];
</script>

<TreemapChart
  {data}
  value="cost"
  label="service"
  group="team"
  title="Cloud spend"
  upLabel="All teams"
  locale="en-US"
  bind:root
  bind:hidden
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  on:legend:toggle={(e) => ontoggle(e.detail)}
  {...options}
/>
<output data-testid="selected">{selected ?? ""}</output>
<output data-testid="hidden">{hidden.join()}</output>
