<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { DonutChart, Heatmap, Histogram } from "carbon-components-svelte/viz";

  const sessions = [
    { device: "Desktop", browser: "Chrome", sessions: 38_200 },
    { device: "Desktop", browser: "Firefox", sessions: 13_800 },
    { device: "Mobile", browser: "Safari", sessions: 19_800 },
    { device: "Mobile", browser: "Chrome", sessions: 11_200 },
    { device: "Tablet", browser: "Safari", sessions: 11_000 },
    { device: "TV", browser: "Other", sessions: 4000 },
    { device: "Watch", browser: "Other", sessions: 1300 },
    { device: "Console", browser: "Other", sessions: 700 },
  ];

  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const BLOCKS = ["00–04", "04–08", "08–12", "12–16", "16–20", "20–24"];
  const SHAPE = [4, 9, 58, 66, 41, 17];
  const requests = DAYS.flatMap((day, d) =>
    BLOCKS.map((block, b) => ({
      day,
      block,
      requests: Math.round(
        SHAPE[b] * (d > 4 ? 0.35 : 1) * (1 + ((d * 7 + b * 3) % 5) / 10) * 100,
      ),
    })),
  ).filter((row) => row.day !== "Sun" || row.block !== "00–04");

  const services = ["checkout", "inventory-reservations-worker", "search"];
  const hourly = services.flatMap((service, s) =>
    Array.from({ length: 24 }, (_, hour) => ({
      service,
      hour: `${String(hour).padStart(2, "0")}:00`,
      errors: (hour * 7 + s * 13) % 23,
    })),
  );

  const METRICS = ["Latency", "Errors", "Traffic", "Saturation"];
  const R = [
    [1, 0.72, 0.31, 0.64],
    [0.72, 1, -0.12, 0.48],
    [0.31, -0.12, 1, -0.55],
    [0.64, 0.48, -0.55, 1],
  ];
  const correlation = METRICS.flatMap((a, i) =>
    METRICS.map((b, j) => ({ a, b, r: R[i][j] })),
  );

  const latency = Array.from({ length: 1200 }, (_, i) => {
    const u = ((i * 7919) % 1200) / 1200 + 0.0004;
    return { latencyMs: Math.round(20 - 70 * Math.log(1 - u * 0.985)) };
  });

  let device: string | null = "Mobile";
  let slot: { row: string; column: string } | null = {
    row: "12–16",
    column: "Wed",
  };
</script>

<main style="display: grid; gap: 2rem; padding: 1rem;">
  <h1 class="bx--visually-hidden">Donut, heatmap and histogram</h1>
  <div data-testid="donut">
    <DonutChart
      data={sessions}
      value="sessions"
      category="device"
      title="Sessions by device"
      maxSlices={5}
      valueType="both"
      selectable
      bind:selected={device}
    />
  </div>

  <div data-testid="heatmap">
    <Heatmap
      data={requests}
      x="day"
      y="block"
      value="requests"
      title="Requests by day and time"
      rowHeader="Time"
      cellLabels
      selectable
      bind:selected={slot}
    />
  </div>

  <div data-testid="wide" style="max-width: 22rem;">
    <Heatmap
      data={hourly}
      x="hour"
      y="service"
      value="errors"
      palette="teal"
      size="sm"
      title="Errors by hour"
      rowHeader="Service"
    />
  </div>

  <Heatmap
    data={correlation}
    x="a"
    y="b"
    value="r"
    palette="red-cyan"
    domain={[-1, 1]}
    format={{ maximumFractionDigits: 2 }}
    cellLabels
    title="Correlation between signals"
  />

  <Heatmap
    data={requests}
    x="day"
    y="block"
    value="requests"
    shape="circle"
    title="Requests, as circles"
    rowHeader="Time"
  />

  <div data-testid="histogram">
    <Histogram
      data={latency}
      x="latencyMs"
      bins={30}
      markers={[
        { x: 68, label: "p50" },
        { x: 220, label: "p95" },
      ]}
      seriesLabel="Requests"
      title="Request latency"
      xTitle="Milliseconds"
      yTitle="Requests"
      height={260}
    />
  </div>

  {#each [true, false] as loading (loading)}
    <div
      data-testid={loading ? "narrow-loading" : "narrow"}
      style="width: 12rem"
    >
      <DonutChart
        data={sessions}
        value="sessions"
        category="device"
        title={loading ? "Devices, loading" : "Devices"}
        diameter={320}
        {loading}
      />
    </div>
  {/each}
</main>
