<script lang="ts">
  import CandlestickChart from "carbon-components-svelte/viz/CandlestickChart/CandlestickChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = {
    day: string;
    open: number | null;
    high: number | null;
    low: number | null;
    close: number | null;
  };

  export let data: ReadonlyArray<Row> = [
    { day: "Mon", open: 100, high: 108, low: 95, close: 106 },
    { day: "Tue", open: 106, high: 110, low: 99, close: 101 },
    { day: "Wed", open: 101, high: 104, low: 98, close: 101 },
    { day: "Thu", open: 101, high: null, low: 98, close: 103 },
    { day: "Fri", open: 101, high: 112, low: 100, close: 111 },
  ];
  export let options: Partial<ComponentProps<CandlestickChart<Row>>> = {};
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
</script>

<CandlestickChart
  {data}
  x="day"
  open="open"
  high="high"
  low="low"
  close="close"
  title="Price"
  width={640}
  locale="en-US"
  {...options}
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
/>
