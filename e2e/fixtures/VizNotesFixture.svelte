<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import {
    BarChart,
    ChartAnnotations,
    ChartAnomalies,
    LineChart,
    RetentionChart,
  } from "carbon-components-svelte/viz";

  const at = (hour: number) => new Date(2026, 11, 14, hour);

  // One Monday: press 4 stops at 1 PM, and its seals are changed by 4 PM.
  const PARTS = [
    90, 448, 420, 412, 443, 430, 372, 290, 198, 196, 414, 443, 415, 387, 441,
    424, 40,
  ];
  const parts = PARTS.map((count, i) => ({ time: at(6 + i), parts: count }));
  const stops = [
    { x: at(13), y: 290, label: "Press 4 stopped", kind: "error" as const },
    { x: at(16), y: 414, label: "Seals changed", kind: "success" as const },
  ];
  const everyKind = [
    { x: at(7), y: 448, label: "Late shift ended", kind: "info" as const },
    ...stops,
    { x: at(15), y: 196, label: "Out of pallets", kind: "warning" as const },
    { x: at(21), y: 424, label: "Last pallet out" },
  ];

  const latency = Array.from({ length: 60 }, (_, i) => ({
    minute: i,
    ms:
      ({ 18: 38.4, 41: 51, 42: 49.5 } as Record<number, number>)[i] ??
      Math.round((44 + Math.sin(i / 9) * 2 + ((i * 7) % 5) / 4) * 10) / 10,
    odd: i === 18 || i === 41 || i === 42,
  }));

  const visits = ["Mon", "Tue", "Wed", "Thu", "Fri"].map((day, i) => ({
    day,
    visits: [320, 410, 180, 390, 450][i],
  }));

  const KEPT = [1, 0.73, 0.6, 0.52, 0.48, 0.45, 0.43];
  const again = [
    ["2025 Q3", 0, 7],
    ["2025 Q4", -0.02, 7],
    ["2026 Q1", 0.03, 5],
    ["2026 Q2", 0.08, 3],
  ].flatMap(([quarter, more, count]) =>
    KEPT.slice(0, Number(count)).map((share, i) => ({
      quarter,
      month: i * 2,
      share: i === 0 ? 1 : share + Number(more),
    })),
  );
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Notes on a chart</h1>
  <div
    style="display: grid; gap: 2rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));"
  >
    <div data-testid="stops">
      <LineChart
        data={parts}
        x="time"
        y="parts"
        title="Parts per hour"
        height={260}
      >
        <ChartAnnotations items={stops} />
      </LineChart>
    </div>
    <div data-testid="kinds">
      <LineChart
        data={parts}
        x="time"
        y="parts"
        title="Every kind of note"
        height={260}
      >
        <ChartAnnotations items={everyKind} />
      </LineChart>
    </div>
    <div data-testid="anomalies">
      <LineChart
        data={latency}
        x="minute"
        y="ms"
        title="Latency, ms"
        height={260}
      >
        <ChartAnomalies when="odd" />
      </LineChart>
    </div>
    <div data-testid="retention">
      <RetentionChart
        data={again}
        x="month"
        y="share"
        series="quarter"
        title="Customers who ordered again"
        xTitle="Months since the first order"
        baseline={0.5}
        baselineLabel="Target"
        height={260}
      />
    </div>
    <div data-testid="bars">
      <BarChart data={visits} x="day" y="visits" title="Visits" height={260}>
        <ChartAnnotations
          items={[{ x: "Wed", y: 180, label: "Road closed", kind: "warning" }]}
        />
      </BarChart>
    </div>
    <div data-testid="narrow" style="max-inline-size: 16rem;">
      <LineChart
        data={parts}
        x="time"
        y="parts"
        title="In a narrow column"
        height={200}
      >
        <ChartAnnotations items={everyKind} />
      </LineChart>
    </div>
  </div>
</main>
