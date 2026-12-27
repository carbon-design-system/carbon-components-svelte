<script lang="ts">
  import BarChart from "carbon-components-svelte/viz/BarChart/BarChart.svelte";

  export let brush: [number | Date, number | Date] | null = null;
  export let zoom: [number, number] | null = null;
  export let count = 6;
  export let onbrush: (range: unknown) => void = () => {};

  const data = Array.from({ length: count }, (_, i) => ({
    week: new Date(2026, 8, 7 + i * 7),
    amount: 10 + i,
  }));
</script>

<BarChart
  {data}
  x="week"
  y="amount"
  title="Amount by week"
  xLabelFormat={(week) => `Sep ${new Date(Number(week)).getDate()}`}
  brushable={{ startLabel: "First week", endLabel: "Last week" }}
  {zoom}
  bind:brush
  on:brush={({ detail }) => onbrush(detail.range)}
/>
