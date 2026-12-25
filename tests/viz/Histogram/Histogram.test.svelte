<script lang="ts">
  import Histogram from "carbon-components-svelte/viz/Histogram/Histogram.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { ms: number | null };

  export let data: ReadonlyArray<Row> = [1, 2, 2, 3, 3, 3, 4, 4, 5, 9].map(
    (ms) => ({ ms }),
  );
  export let options: Partial<ComponentProps<Histogram<Row>>> = {};
  export let onselect: (detail: unknown) => void = () => {};
</script>

<Histogram
  {data}
  x="ms"
  bins={5}
  domain={[0, 10]}
  title="Latency"
  xTitle="Milliseconds"
  width={640}
  locale="en-US"
  on:select={(e) => onselect(e.detail)}
  {...options}
/>
