<script lang="ts">
  import CirclePackChart from "carbon-components-svelte/viz/CirclePackChart/CirclePackChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { team: string; service: string; cost: number };

  export let options: Partial<ComponentProps<CirclePackChart<Row>>> = {};
  export let hidden: ReadonlyArray<string | number> = [];
  export let selected: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { team: "Platform", service: "Compute", cost: 4000 },
    { team: "Platform", service: "Storage", cost: 2000 },
    { team: "Data", service: "Warehouse", cost: 3500 },
    { team: "Data", service: "Warehouse", cost: 450 },
    { team: "Web", service: "Edge", cost: 50 },
  ];
</script>

<CirclePackChart
  {data}
  value="cost"
  label="service"
  group="team"
  title="Cloud"
  locale="en-US"
  bind:hidden
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
/>
<output data-testid="selected">{selected ?? ""}</output>
<output data-testid="hidden">{hidden.join()}</output>
