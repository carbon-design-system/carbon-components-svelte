<script lang="ts">
  import ParetoChart from "carbon-components-svelte/viz/ParetoChart/ParetoChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { cause: string; tickets: number };

  export let options: Partial<ComponentProps<ParetoChart<Row>>> = {};
  export let onselect: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { cause: "Timeout", tickets: 10 },
    { cause: "Crash", tickets: 50 },
    { cause: "Typo", tickets: 5 },
    { cause: "Login", tickets: 35 },
  ];
</script>

<ParetoChart
  {data}
  x="cause"
  y="tickets"
  title="Tickets by cause"
  width={600}
  locale="en-US"
  {...options}
  on:select={(e) => onselect(e.detail)}
/>
