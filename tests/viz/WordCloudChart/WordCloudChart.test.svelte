<script lang="ts">
  import { WordCloudChart } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<WordCloudChart>> = {};
  export let onhover: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};

  const data = [
    { word: "late", count: 9, tone: "Bad" },
    { word: "on time", count: 12, tone: "Good" },
    { word: "fast", count: 4, tone: "Good" },
  ];
  let selected: string | null = null;
</script>

<WordCloudChart
  {data}
  word="word"
  value="count"
  group="tone"
  title="Reviews"
  bind:selected
  {...options}
  on:hover={(event) => onhover(event.detail)}
  on:select={(event) => onselect(event.detail)}
/>
<span data-testid="selected">{selected ?? ""}</span>
