<script lang="ts">
  import DivergingBarChart from "carbon-components-svelte/viz/DivergingBarChart/DivergingBarChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { question: string; answer: string; count: number };

  const answers = ["No", "Rather no", "Neutral", "Rather yes", "Yes"];

  export let data: ReadonlyArray<Row> = Object.entries({
    "On time": [5, 10, 20, 40, 25],
    Clear: [10, 40, 20, 20, 10],
  }).flatMap(([question, counts]) =>
    counts.map((count, i) => ({ question, answer: answers[i], count })),
  );
  export let options: Partial<ComponentProps<DivergingBarChart<Row>>> = {};
</script>

<DivergingBarChart
  {data}
  x="question"
  y="count"
  series="answer"
  order={answers}
  middle="Neutral"
  title="Survey"
  locale="en-US"
  {...options}
/>
