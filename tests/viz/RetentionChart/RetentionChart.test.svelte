<script lang="ts">
  import RetentionChart from "carbon-components-svelte/viz/RetentionChart/RetentionChart.svelte";

  export let from = 0;
  export let baseline: number | undefined = undefined;
  export let tooltip = true;

  $: data = ["Q1", "Q2"].flatMap((quarter, q) =>
    [1, 0.6, 0.4]
      .map((share, month) => ({
        quarter,
        month,
        share: month === 0 ? share : share + q / 10,
      }))
      .filter(({ month }) => month >= from),
  );
</script>

<RetentionChart
  {data}
  x="month"
  y="share"
  series="quarter"
  title="Ordered again"
  {baseline}
  baselineLabel="Goal"
  {tooltip}
/>
