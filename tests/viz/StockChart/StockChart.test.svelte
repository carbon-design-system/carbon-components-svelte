<script lang="ts">
  import StockChart from "carbon-components-svelte/viz/StockChart/StockChart.svelte";
  import type { ComponentProps } from "svelte";

  const days = Array.from({ length: 40 }, (_, i) => {
    const open = 100 + (i % 7) * 2;
    const close = open + (i % 3 === 0 ? -1 : 1);
    return {
      day: `D${i + 1}`,
      open,
      high: Math.max(open, close) + 1,
      low: Math.min(open, close) - 1,
      close,
      volume: 1000 + i * 10,
    };
  });

  export let options: Partial<
    ComponentProps<StockChart<(typeof days)[number]>>
  > = {};
  export let zoom: [number | Date, number | Date] | null = null;
  export let onselect: (detail: unknown) => void = () => {};
</script>

<StockChart
  data={days}
  x="day"
  open="open"
  high="high"
  low="low"
  close="close"
  title="Price"
  width={640}
  locale="en-US"
  bind:zoom
  {...options}
  on:select={(e) => onselect(e.detail)}
/>
