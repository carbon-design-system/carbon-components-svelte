<script lang="ts">
  import BulletChart from "carbon-components-svelte/viz/BulletChart/BulletChart.svelte";
  import KpiCard from "carbon-components-svelte/viz/KpiCard/KpiCard.svelte";
  import Sparkline from "carbon-components-svelte/viz/Sparkline/Sparkline.svelte";

  export let loading = false;
  export let error = false;
  export let errorText = "Sales didn't load";
  export let value: number | null = 1280000;
</script>

<KpiCard
  label="Monthly revenue"
  {value}
  format={{ style: "currency", currency: "USD", notation: "compact" }}
  delta={0.123}
  deltaLabel="vs last month"
  locale="en-US"
  {loading}
  {error}
  subtitle="Net of refunds"
  status="cautious"
  statusLabel="Over target"
  asOf={new Date(2026, 9, 24, 9, 41)}
  data-testid="full"
>
  <Sparkline slot="chart" values={[3, 5, 4, 8, 9]} label="Trend" />
  <BulletChart
    slot="footer"
    value={1.28}
    target={1.5}
    max={2}
    label="Against target"
  />
</KpiCard>
<KpiCard
  label="Churn"
  value={0.021}
  format={{ style: "percent", maximumFractionDigits: 1 }}
  delta={-0.004}
  positive="down"
  href="/churn"
  deltaDescription={({ amount }) => `Rückgang um ${amount}`}
  data-testid="link"
/>
<KpiCard label="Sales" error {errorText} data-testid="retry">
  <button slot="error" type="button">Load again</button>
</KpiCard>
<KpiCard label="Signups" value={412} class="custom" data-testid="bare" />
<KpiCard label="Checks passed" data-testid="slot">
  <svelte:fragment slot="value">12 of 14</svelte:fragment>
</KpiCard>
