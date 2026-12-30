<script lang="ts">
  import WaterfallChart from "carbon-components-svelte/viz/WaterfallChart/WaterfallChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { step: string; change: number | null };

  export let data: ReadonlyArray<Row> = [
    { step: "Start", change: 100 },
    { step: "Sales", change: 60 },
    { step: "Refunds", change: -30 },
    { step: "End", change: null },
  ];
  export let totals: ReadonlyArray<string> = ["Start", "End"];
  export let options: Partial<ComponentProps<WaterfallChart<Row>>> = {};
  export let onselect: (detail: unknown) => void = () => {};
</script>

<WaterfallChart
  {data}
  x="step"
  y="change"
  {totals}
  title="Revenue bridge"
  width={640}
  locale="en-US"
  {...options}
  on:select={(e) => onselect(e.detail)}
/>
