<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import {
    AreaChart,
    BarChart,
    ChartReadout,
    ChartRuler,
    LineChart,
    SmallMultiples,
  } from "carbon-components-svelte/viz";

  const at = (minute: number) => new Date(2026, 11, 14, 12, minute);
  const DOWN = [112, 161];
  const regions: Array<[name: string, base: number, takes: number]> = [
    ["Frankfurt", 4100, 0],
    ["Dublin", 2300, 0.58],
    ["Paris", 1900, 0.42],
    ["Virginia", 3400, 0],
    ["São Paulo", 900, 0],
    ["Singapore", 1300, 0],
  ];
  const wave = (seed: number, i: number) =>
    Math.sin(i / 3.1 + seed) * 0.6 + Math.sin(i / 1.3 + seed * 2.7) * 0.4;
  const traffic = regions.flatMap(([region, base, takes], seed) =>
    Array.from({ length: 49 }, (_, i) => {
      const isDown = i * 5 > DOWN[0] && i * 5 <= DOWN[1];
      const own = base * (1 + wave(seed, i) * 0.045);
      const value =
        region === "Frankfurt" && isDown
          ? 0
          : own + (isDown ? takes * 4100 : 0);
      return { time: at(i * 5), region, value: Math.round(value / 10) * 10 };
    }),
  );
  const orders = [
    { line: "Pumps", counts: [182, 204, 231, 268] },
    { line: "Valves", counts: [340, 322, 335, 351] },
    { line: "Seals", counts: [96, 118, 90, 74] },
  ].flatMap(({ line, counts }) =>
    counts.map((count, i) => ({ quarter: `Q${i + 1}`, line, count })),
  );
  const plant = Array.from({ length: 12 }, (_, l) =>
    Array.from({ length: 25 }, (_, i) => ({
      time: new Date(2026, 11, 14, 6, i * 30),
      line: `Line ${l + 1}`,
      parts: Math.round(
        420 + wave(l + 1, i) * 60 - (l === 6 && i > 13 ? 230 : 0),
      ),
    })),
  ).flat();

  const short = (value: number) =>
    value >= 1000
      ? `${(value / 1000).toFixed(1).replace(".0", "")}k`
      : `${value}`;
  const clock = (value: Date) =>
    value.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Small multiples</h1>
  <Stack gap={8}>
    <SmallMultiples
      data={traffic}
      facet="region"
      x="time"
      y="value"
      title="Requests a second"
      data-testid="traffic"
      let:facet
      let:rows
      let:yDomain
      let:xDomain
      let:syncId
    >
      <LineChart
        data={rows}
        x="time"
        y="value"
        title={facet}
        {yDomain}
        {xDomain}
        {syncId}
        height={200}
        legend={false}
        points="hover"
        tooltip={false}
        xFormat={clock}
        yFormat={short}
      >
        <ChartReadout slot="actions" />
        <ChartRuler />
      </LineChart>
      <svelte:fragment slot="actions" let:x>
        {x === null ? "" : clock(new Date(x))}
      </svelte:fragment>
    </SmallMultiples>
    <SmallMultiples
      data={traffic.slice(0, 147)}
      facet="region"
      x="time"
      y="value"
      data-testid="tooltips"
      let:facet
      let:rows
      let:yDomain
      let:xDomain
      let:syncId
    >
      <LineChart
        data={rows}
        x="time"
        y="value"
        title={facet}
        {yDomain}
        {xDomain}
        {syncId}
        height={170}
        legend={false}
        points="hover"
        xFormat={clock}
        yFormat={short}
      />
    </SmallMultiples>
    <SmallMultiples
      data={orders}
      facet="line"
      y="count"
      title="Orders"
      data-testid="orders"
      let:facet
      let:rows
      let:yDomain
      let:syncId
    >
      <BarChart
        data={rows}
        x="quarter"
        y="count"
        title={facet}
        {yDomain}
        {syncId}
        height={160}
        legend={false}
        tooltip={false}
      >
        <ChartReadout slot="actions" />
      </BarChart>
    </SmallMultiples>
    <SmallMultiples
      data={plant}
      facet="line"
      x="time"
      y="parts"
      columns={6}
      minColumnWidth="9rem"
      title="Parts an hour"
      data-testid="plant"
      let:facet
      let:rows
      let:yDomain
      let:xDomain
      let:syncId
    >
      <AreaChart
        data={rows}
        x="time"
        y="parts"
        title={facet}
        {yDomain}
        {xDomain}
        {syncId}
        height={110}
        legend={false}
        tooltip={false}
        xFormat={clock}
      >
        <ChartReadout slot="actions" />
        <ChartRuler />
      </AreaChart>
    </SmallMultiples>
  </Stack>
</main>
