<script lang="ts">
  import { RadarChart } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<RadarChart>> = {};
  export let onhover: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};

  const data = [
    { topic: "Price", carrier: "Halden", score: 4 },
    { topic: "Speed", carrier: "Halden", score: 9 },
    { topic: "Contact", carrier: "Halden", score: 7 },
    { topic: "Price", carrier: "Alpina", score: 8 },
    { topic: "Speed", carrier: "Alpina", score: 5 },
  ];
  let selected: string | null = null;
</script>

<RadarChart
  {data}
  axis="topic"
  value="score"
  series="carrier"
  title="Scores"
  bind:selected
  {...options}
  on:hover={(event) => onhover(event.detail)}
  on:select={(event) => onselect(event.detail)}
/>
<span data-testid="selected">{selected ?? ""}</span>
