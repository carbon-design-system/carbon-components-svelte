<script lang="ts">
  import ChoroplethChart from "carbon-components-svelte/viz/ChoroplethChart/ChoroplethChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { area: string; sales: number | null };

  export let options: Partial<ComponentProps<ChoroplethChart<Row>>> = {};
  export let selected: string | null = null;
  export let selectedPoint: string | null = null;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};

  const features = ["West", "Central", "East"].map((name, i) => ({
    id: name.toLowerCase(),
    properties: { name },
    geometry: {
      type: "Polygon" as const,
      coordinates: [
        [
          [i * 10, 0],
          [i * 10 + 10, 0],
          [i * 10 + 10, 10],
          [i * 10, 10],
        ],
      ],
    },
  }));
  const data: Row[] = [
    { area: "west", sales: 10 },
    { area: "west", sales: 30 },
    { area: "east", sales: 100 },
    { area: "central", sales: null },
  ];
</script>

<ChoroplethChart
  {features}
  {data}
  region="area"
  value="sales"
  title="Sales"
  bind:selected
  bind:selectedPoint
  on:hover={(e) => onhover(e.detail)}
  on:select={(e) => onselect(e.detail)}
  {...options}
/>
<output data-testid="selected">{selected ?? ""}</output>
<output data-testid="selected-point">{selectedPoint ?? ""}</output>
