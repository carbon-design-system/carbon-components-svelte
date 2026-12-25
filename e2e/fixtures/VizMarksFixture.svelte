<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import {
    BarChart,
    ChartBand,
    ChartThreshold,
    LineChart,
    ScatterChart,
  } from "carbon-components-svelte/viz";

  const TIERS = ["Standard", "Compute", "Memory"];
  const instances = Array.from({ length: 60 }, (_, i) => {
    const t = i % 3;
    const u = ((i * 7919) % 97) / 97;
    const v = ((i * 104_729) % 89) / 89;
    const cpu = Math.round(12 + u * 80);
    return {
      name: `${TIERS[t][0].toLowerCase()}-${i}`,
      tier: TIERS[t],
      cpu,
      latency: Math.round(40 + cpu * (1.2 + t * 0.9) + v * 70),
      cost: Math.round((20 + u * 60) * (1 + t) * (0.6 + v)),
    };
  });
  const few = instances.filter((_, i) => i % 4 === 0);
  const DAY = 86_400_000;
  const demand = Array.from({ length: 26 }, (_, i) => {
    const units = Math.round(420 + i * 9 + Math.sin(i / 2) * 60);
    const spread = Math.max(0, i - 17) * 14;
    return {
      week: new Date(Date.UTC(2026, 0, 5, 12) + i * 7 * DAY),
      units,
      low: i < 17 ? null : units - spread,
      high: i < 17 ? null : units + spread,
    };
  });
  const stock = [
    { store: "Rotterdam", days: 21 },
    { store: "Antwerp", days: 12 },
    { store: "Hamburg", days: 6 },
  ];
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Points, thresholds and bands</h1>
  <div data-testid="scatter">
    <ScatterChart
      data={instances}
      x="cpu"
      y="latency"
      series="tier"
      title="Latency against CPU"
      xTitle="CPU %"
      yTitle="Latency (ms)"
      symbols="auto"
      height={260}
    >
      <ChartThreshold y={250} label="Objective" />
    </ScatterChart>
  </div>

  <ScatterChart
    data={few}
    x="cpu"
    y="latency"
    series="tier"
    size="cost"
    sizeLabel="Cost"
    label="name"
    labels="auto"
    title="Sized by cost"
    height={260}
  />

  <div data-testid="painted">
    <ScatterChart
      data={instances}
      x="cpu"
      y="latency"
      series="tier"
      title="Painted"
      symbols="auto"
      renderer="canvas"
      height={220}
    />
  </div>

  <LineChart
    data={demand}
    x="week"
    y="units"
    title="Units a week"
    forecastFrom={demand[17].week}
    forecastLabel="Today"
    height={240}
  >
    <ChartBand lower="low" upper="high" />
    <ChartThreshold
      y={600}
      to={700}
      label="Capacity"
      kind="warning"
      labelAlign="start"
    />
    <ChartThreshold y={450} label="Minimum" kind="info" labelPosition="below" />
  </LineChart>

  <div data-testid="narrow" style="max-width: 18rem;">
    <BarChart
      data={stock}
      x="store"
      y="days"
      title="Days of stock"
      orientation="horizontal"
      height={180}
    >
      <ChartThreshold y={25} label="Agreed with the buyer" kind="success" />
    </BarChart>
  </div>
</main>
