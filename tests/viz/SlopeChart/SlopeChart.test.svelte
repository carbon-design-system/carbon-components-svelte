<script lang="ts">
  import SlopeChart from "carbon-components-svelte/viz/SlopeChart/SlopeChart.svelte";
  import { type ComponentProps, setContext } from "svelte";
  import { readable } from "svelte/store";
  import { CHART_COLORS_CONTEXT } from "../../../src/viz/Chart/context.js";

  type Row = { year: number; team: string; score: number | null };

  export let data: ReadonlyArray<Row> = [
    { year: 2024, team: "Web", score: 62 },
    { year: 2024, team: "Data", score: 58 },
    { year: 2024, team: "Mobile", score: 41 },
    { year: 2025, team: "Web", score: 71 },
    { year: 2025, team: "Data", score: 39 },
    { year: 2025, team: "Mobile", score: 41 },
  ];
  export let options: Partial<ComponentProps<SlopeChart<Row>>> = {};
  export let pageColors: Record<string, string> = {};
  export let selected: string | null = null;
  export let view: "chart" | "table" = "chart";
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};

  setContext(CHART_COLORS_CONTEXT, readable(pageColors));
</script>

<SlopeChart
  {data}
  x="year"
  y="score"
  series="team"
  title="Score change"
  locale="en-US"
  bind:selected
  bind:view
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
/>
<output>{selected ?? ""}</output>
