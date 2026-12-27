<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { AreaChart, LineChart } from "carbon-components-svelte/viz";

  const DAY = 86_400_000;
  const START = Date.UTC(2026, 0, 1, 12);
  const REGIONS = ["EMEA", "APAC", "AMER"];
  const data = Array.from({ length: 24 }, (_, i) =>
    REGIONS.map((region, r) => ({
      date: new Date(START + i * 15 * DAY),
      region,
      revenue: Math.round(
        30_000 + r * 9000 + Math.sin(i / 3 + r) * 9000 - (i === 8 ? 40_000 : 0),
      ),
    })),
  ).flat();
  const single = data.filter((row) => row.region === "EMEA");
  const many = Array.from({ length: 14 }, (_, r) =>
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => ({
      month,
      region: `Series ${r + 1}`,
      revenue: 30 + r * 4 + Math.round(Math.sin(i + r) * 10) + i * 3,
    })),
  ).flat();
  const none: typeof single = [];
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Charts</h1>
  <LineChart
    {data}
    x="date"
    y="revenue"
    series="region"
    title="Revenue by region"
    subtitle="USD, net"
    labels="none"
    toolbar={{ copy: true, sound: true }}
    zoomBar
  />

  <div data-testid="headless" style="max-width: 20rem; margin-block: 1rem;">
    <LineChart
      data={single}
      x="date"
      y="revenue"
      aria-label="EMEA revenue"
      height={208}
      zoomable
    />
  </div>

  <AreaChart
    {data}
    x="date"
    y={(row) => Math.max(0, row.revenue)}
    series="region"
    title="Total revenue"
    stack="stacked"
    height={220}
  />

  <LineChart
    {data}
    x="date"
    y="revenue"
    series="region"
    title="AMER against the others"
    highlight={["AMER"]}
    forecastFrom={new Date(START + 200 * DAY)}
    forecastLabel="Today"
    height={220}
  />

  <LineChart
    data={none}
    x="date"
    y="revenue"
    title="Nothing yet"
    height={160}
  />
  <LineChart
    {data}
    x="date"
    y="revenue"
    series="region"
    title="On its way"
    loading
    height={160}
  />
  <LineChart data={none} x="date" y="revenue" title="Failed" error height={160}>
    <a slot="error" class="bx--link" href="#retry">Retry</a>
  </LineChart>

  <div data-testid="narrow" style="width: 15rem;">
    <LineChart
      data={many}
      x="month"
      y="revenue"
      series="region"
      title="Fourteen series"
      labels="none"
      height={200}
    />
  </div>
</main>
