<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Tile } from "carbon-components-svelte";
  import { ForestPlot, RidgelineChart } from "carbon-components-svelte/viz";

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

  const cycles = ["Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7", "Dec 14"]
    .map((week, w) => ({ week, late: w > 3 }))
    .flatMap(({ week, late }) =>
      Array.from({ length: 160 }, (_, i) => ({
        week,
        seconds:
          Math.round(normal(late && i % 4 === 0 ? 48 : 41, 1.3) * 10) / 10,
      })),
    );
  const started = [
    ...cycles,
    ...[40.8, 41, 41.1, 41.3].map((seconds) => ({ week: "Dec 21", seconds })),
  ];
  const waits = Object.entries({
    "Gdańsk, the night shift at the harbor": 3,
    Lyon: 9,
    Osaka: 6,
  }).flatMap(([site, mean]) =>
    Array.from({ length: 120 }, () => ({
      site,
      minutes: Math.round(-mean * Math.log(random()) * 10) / 10,
    })),
  );
  const trials = [
    { trial: "New seals", change: -2.4, lo: -3.1, hi: -1.7, parts: 420 },
    { trial: "Oil at 45 °C", change: -1.6, lo: -2.2, hi: -1, parts: 510 },
    { trial: "Shorter stroke", change: -0.9, lo: -2, hi: 0.2, parts: 90 },
    { trial: "Second operator", change: -0.3, lo: -0.9, hi: 0.3, parts: 300 },
    { trial: "Slower feed", change: 0.8, lo: 0.2, hi: 1.4, parts: 280 },
  ];
  const exact = [
    { trial: "Second operator at night", change: -2.41, lo: -3.12, hi: -1.7 },
    { trial: "New seals", change: -0.35, lo: -0.98, hi: 0.28 },
  ];
  const ratios = [
    { study: "Lyon 2023", ratio: 0.72, lo: 0.51, hi: 1.02, people: 240 },
    { study: "Osaka 2024", ratio: 0.64, lo: 0.49, hi: 0.83, people: 610 },
    { study: "Tacoma 2025", ratio: 0.91, lo: 0.7, hi: 1.18, people: 480 },
    { study: "Gdańsk 2026", ratio: 0.58, lo: 0.36, hi: 0.94, people: 150 },
  ];
</script>

<main>
  <h1 class="bx--visually-hidden">Ranges</h1>
  <div class="grid">
    <RidgelineChart
      data={cycles}
      x="seconds"
      series="week"
      title="Cycle time by week, seconds"
      rowHeight={40}
      toolbar
      data-testid="ridgeline"
    />
    <ForestPlot
      data={trials}
      label="trial"
      estimate="change"
      lo="lo"
      hi="hi"
      weight="parts"
      nullValue={0}
      format={{ signDisplay: "exceptZero" }}
      title="Trials, change in seconds"
      rowHeight={40}
      toolbar
      data-testid="forest"
    />
    <Tile>
      <RidgelineChart
        data={waits}
        x="minutes"
        series="site"
        order="median"
        colorBy="series"
        title="Waiting time"
        subtitle="Minutes"
        xTitle="Minutes in line"
      />
    </Tile>
    <Tile>
      <ForestPlot
        data={ratios}
        label="study"
        estimate="ratio"
        lo="lo"
        hi="hi"
        weight="people"
        scale="log"
        nullValue={1}
        overall={{ estimate: 0.72, lo: 0.6, hi: 0.86 }}
        title="Failures with the new alloy"
        subtitle="Times those with the old one"
      />
    </Tile>
    <RidgelineChart
      data={cycles}
      x="seconds"
      series="week"
      highlight={["Dec 7", "Dec 14"]}
      title="A second peak since December 7"
      selected="Dec 14"
    />
    <ForestPlot
      data={trials}
      label="trial"
      estimate="change"
      lo="lo"
      hi="hi"
      nullValue={0}
      highlight={["New seals"]}
      selected="New seals"
      title="New seals help most"
    />
    <RidgelineChart
      data={started}
      x="seconds"
      series="week"
      title="The last week has only four values"
    />
    <div style:max-width="427px">
      <ForestPlot
        data={exact}
        label="trial"
        estimate="change"
        lo="lo"
        hi="hi"
        nullValue={0}
        title="Two decimals in a narrow place"
        data-testid="narrow"
      />
    </div>
  </div>
</main>

<style>
  main {
    padding: 1rem;
  }

  .grid {
    display: grid;
    align-items: start;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 500px), 1fr));
  }
</style>
