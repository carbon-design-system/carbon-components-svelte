<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Tile } from "carbon-components-svelte";
  import {
    BarChart,
    BeeswarmChart,
    BoxplotChart,
    Chart,
    ChartAxis,
    ChartContours,
    ChartErrorBars,
    ChartGrid,
    ChartHexbin,
    ChartQuadrants,
    ChartTrend,
    Histogram,
    ScatterChart,
    ViolinPlot,
  } from "carbon-components-svelte/viz";

  let seed = 7;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const normal = (mean: number, deviation: number) =>
    mean +
    deviation *
      Math.sqrt(-2 * Math.log(random())) *
      Math.cos(2 * Math.PI * random());
  const repeat = <T,>(length: number, make: (i: number) => T) =>
    Array.from({ length }, (_, i) => make(i));

  const cycles = Object.entries({
    Bracket: [39, 1.2],
    Housing: [44, 2.4],
    "Cover plate": [41, 1.6],
    Flange: [47, 3.2],
  }).flatMap(([part, [mean, deviation]]) =>
    repeat(60, () => ({
      part,
      seconds: Math.round(normal(mean, deviation) * 10) / 10,
    })),
  );
  const presses = ["Press 3", "Press 4"].flatMap((press, p) =>
    repeat(120, (i) => ({
      press,
      seconds:
        Math.round(normal(i % 3 === 0 ? 52 : 41 + p, 1.6 + p / 2) * 10) / 10,
    })),
  );
  const oil = repeat(140, () => {
    const temperature = Math.round(38 + random() * 30);
    return {
      temperature,
      seconds: Math.round(normal(30 + temperature * 0.28, 1.8) * 10) / 10,
    };
  });
  const parts = repeat(3000, () => {
    const load = Math.min(98, Math.max(4, normal(52, 16)));
    return { load, seconds: Math.max(8, normal(16 + load * 0.5, 7)) };
  });
  const lines = [412, 386, 441, 365, 404].map((mean, i) => ({
    line: `Line ${i + 1}`,
    mean,
    error: [16, 14, 20, 28, 8][i],
  }));
  const shifts = lines.slice(0, 4).flatMap(({ line, mean, error }) =>
    ["Early", "Late"].map((shift, i) => ({
      line,
      shift,
      mean: mean - i * 40,
      low: mean - i * 40 - error,
      high: mean - i * 40 + error * 1.5,
    })),
  );
  const orders = oil.slice(0, 40);
  const waits = ["Queue", "Setup", "Repair"].flatMap((reason, r) =>
    repeat(50, (i) => ({
      reason,
      seconds:
        i === 0 ? 0 : Math.round(10 ** normal(0.8 + r * 0.9, 0.5) * 10) / 10,
    })),
  );
</script>

<main>
  <h1 class="bx--visually-hidden">Spread</h1>
  <div class="grid">
    <BoxplotChart
      data={cycles}
      x="part"
      y="seconds"
      title="Cycle time, seconds"
      toolbar
      height={250}
      data-testid="box"
    />
    <Tile>
      <BeeswarmChart
        data={cycles}
        x="part"
        y="seconds"
        title="Every part, seconds"
        height={250}
        data-testid="swarm"
      />
    </Tile>
    <ViolinPlot
      data={presses}
      x="press"
      y="seconds"
      title="Two peaks, seconds"
      height={250}
      data-testid="violin"
    />
    <BoxplotChart
      data={cycles}
      x="part"
      y="seconds"
      orientation="horizontal"
      highlight={["Flange"]}
      title="Flange spreads most"
      height={250}
    />
    <BeeswarmChart
      data={cycles}
      x="part"
      y="seconds"
      orientation="horizontal"
      highlight={["Flange"]}
      title="Flange, every part"
      height={250}
    />
    <ViolinPlot
      data={cycles}
      x="part"
      y="seconds"
      orientation="horizontal"
      highlight={["Flange"]}
      title="Flange has one long tail"
      height={250}
    />
    <ScatterChart
      data={oil}
      x="temperature"
      y="seconds"
      title="Warm oil is slow"
      xTitle="Oil temperature, °C"
      height={250}
    >
      <ChartTrend label={({ r2 }) => `R² ${r2.toFixed(2)}`} />
    </ScatterChart>
    <Chart
      data={parts}
      x="load"
      y="seconds"
      title="Parts by load"
      height={250}
      data-testid="hexbin"
    >
      <ChartGrid />
      <ChartAxis position="bottom" />
      <ChartAxis position="left" />
      <ChartHexbin radius={9} />
    </Chart>
    <ScatterChart
      data={parts.slice(0, 600)}
      x="load"
      y="seconds"
      title="Parts by load, lines"
      height={250}
      radius={2}
    >
      <ChartContours slot="below" />
    </ScatterChart>
    <BarChart
      data={lines}
      x="line"
      y="mean"
      title="Parts an hour, mean"
      height={250}
      data-testid="errors"
    >
      <ChartErrorBars error="error" />
    </BarChart>
    <BarChart
      data={shifts}
      x="line"
      y="mean"
      series="shift"
      title="By shift"
      height={250}
    >
      <ChartErrorBars lo="low" hi="high" bars={{ mode: "grouped" }} />
    </BarChart>
    <ScatterChart
      data={orders}
      x="temperature"
      y="seconds"
      title="Four groups"
      height={250}
      labels="auto"
      data-testid="quadrants"
    >
      <ChartQuadrants
        x={53}
        y={45}
        names={["Cool, slow", "Warm, slow", "Cool, fast", "Warm, fast"]}
      />
    </ScatterChart>
    <Histogram
      data={waits}
      x="seconds"
      xScale="log"
      bins={12}
      title="Waits, seconds"
      height={250}
      data-testid="log-bins"
    />
    <BeeswarmChart
      data={waits}
      x="reason"
      y="seconds"
      yScale="log"
      title="Waits by reason, seconds"
      height={250}
      data-testid="log-swarm"
    />
  </div>
</main>

<style>
  main {
    padding: 1rem;
  }

  .grid {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
  }
</style>
