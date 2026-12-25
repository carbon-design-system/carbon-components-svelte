<script>
  import { Button, ButtonSet } from "carbon-components-svelte";
  import { BarChart } from "carbon-components-svelte/viz";

  const REGIONS = ["EMEA", "APAC", "AMER", "LATAM"];
  let year = 2025;

  $: data = REGIONS.map((region, i) => ({
    region,
    revenue: 24 + ((year * 7 + i * 13) % 30),
  }));
</script>

<ButtonSet>
  <Button size="small" kind="tertiary" on:click={() => (year += 1)}>
    Next year
  </Button>
</ButtonSet>

<BarChart
  {data}
  x="region"
  y="revenue"
  title="Revenue by region"
  subtitle="{year}, USD millions"
  yDomain={[0, 60]}
  height={220}
  transition
/>
