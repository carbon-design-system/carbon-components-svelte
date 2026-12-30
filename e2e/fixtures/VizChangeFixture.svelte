<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Tile } from "carbon-components-svelte";
  import {
    DumbbellChart,
    LollipopChart,
    ParetoChart,
    WaterfallChart,
  } from "carbon-components-svelte/viz";

  const cost = Object.entries({
    2025: 41.2,
    Wages: 2.1,
    Freight: 1.4,
    Material: 0.5,
    Energy: -0.9,
    Automation: -2.6,
    Scrap: -0.6,
    "2026": 0,
  })
    .sort(([a], [b]) => Number(a === "2026") - Number(b === "2026"))
    .map(([step, change]) => ({ step, change }));
  const lead = Object.entries({
    Bearings: [21, 12],
    Castings: [34, 29],
    Cables: [9, 14],
    Motors: [41, 26],
    Seals: [16, 11],
  }).flatMap(([part, days]) =>
    days.map((value, i) => ({ part, year: String(2025 + i), days: value })),
  );
  const stock = Object.entries({
    Motors: 112,
    Pumps: 88,
    Castings: 74,
    Housings: 63,
    Sensors: 55,
    Valves: 46,
    Bearings: 38,
    Filters: 29,
    Cables: 21,
    Seals: -9,
  }).map(([part, days]) => ({ part, days }));
  const complaints = Object.entries({
    Papers: 64,
    Damaged: 188,
    "Late delivery": 412,
    Other: 29,
    "Wrong part": 121,
    Billing: 41,
  }).map(([cause, count]) => ({ cause, count }));
  const totals = ["2025", "2026"];
</script>

<main>
  <h1 class="bx--visually-hidden">Change</h1>
  <div class="grid">
    <WaterfallChart
      data={cost}
      x="step"
      y="change"
      {totals}
      positive="down"
      title="Operating cost, € million"
      toolbar
      height={250}
    />
    <Tile data-testid="near">
      <WaterfallChart
        data={cost}
        x="step"
        y="change"
        {totals}
        positive="down"
        zero={false}
        title="Near the changes"
        height={250}
      />
    </Tile>
    <WaterfallChart
      data={cost}
      x="step"
      y="change"
      {totals}
      zero={false}
      orientation="horizontal"
      highlight={["Automation"]}
      title="Down the side"
      height={250}
    />
    <DumbbellChart
      data-testid="lead"
      data={lead}
      x="part"
      y="days"
      series="year"
      title="Lead time, days"
      height={250}
    />
    <DumbbellChart
      data={lead}
      x="part"
      y="days"
      series="year"
      orientation="vertical"
      highlight={["Motors"]}
      selected={{ series: "2026", index: 0 }}
      title="Upright"
      height={250}
    />
    <ParetoChart
      data={complaints}
      x="cause"
      y="count"
      title="Complaints by cause"
      valueLabel="Complaints"
      height={250}
    />
    <LollipopChart
      data={stock}
      x="part"
      y="days"
      orientation="horizontal"
      title="Days of stock"
      height={300}
    />
    <LollipopChart
      data={lead}
      x="part"
      y="days"
      series="year"
      title="Two series"
      height={300}
    />
    <LollipopChart
      data={stock}
      x="part"
      y="days"
      highlight={["Seals"]}
      selected={{ series: "Short of stock", index: 0 }}
      title="Short of stock"
      height={300}
    />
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
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
  }
</style>
