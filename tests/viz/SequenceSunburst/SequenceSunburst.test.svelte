<script lang="ts">
  import SequenceSunburst from "carbon-components-svelte/viz/SequenceSunburst/SequenceSunburst.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { way: string; visits: number };

  export let options: Partial<ComponentProps<SequenceSunburst<Row>>> = {};
  export let onselect: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { way: "Home/Search/Cart", visits: 20 },
    { way: "Home/Search", visits: 30 },
    { way: "Search/Cart", visits: 50 },
  ];
</script>

<SequenceSunburst
  {data}
  steps="way"
  value="visits"
  title="Visits"
  locale="en-US"
  on:select={(e) => onselect(e.detail)}
  {...options}
/>
