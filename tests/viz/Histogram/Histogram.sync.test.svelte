<script lang="ts">
  import Chart from "carbon-components-svelte/viz/Chart/Chart.svelte";
  import ChartRuler from "carbon-components-svelte/viz/Chart/ChartRuler.svelte";
  import Histogram from "carbon-components-svelte/viz/Histogram/Histogram.svelte";
  import type { Bin } from "carbon-components-svelte/viz/utils/bin.js";

  export let rangeFormat: ((from: number, to: number) => string) | undefined =
    undefined;

  export let bins: ReadonlyArray<Bin> = [
    { x0: 40, x1: 50, count: 3 },
    { x0: 50, x1: 60, count: 17 },
    { x0: 60, x1: 80, count: 29 },
  ];

  const samples = [56, 60, 61, 80].map((x) => ({ x, y: x }));
  const margin = { left: 48, right: 16 };
</script>

<Chart
  data={samples}
  x="x"
  y="y"
  xDomain={[40, 80]}
  title="Samples"
  width={400}
  {margin}
  syncId="latency"
>
  <ChartRuler data-testid="samples-ruler" />
</Chart>

<Histogram
  {bins}
  {rangeFormat}
  title="Latency"
  width={400}
  {margin}
  locale="en-US"
  syncId="latency"
  tooltip={{ delay: 0 }}
>
  <ChartRuler data-testid="histogram-ruler" />
</Histogram>
