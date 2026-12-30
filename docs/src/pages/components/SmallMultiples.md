---
components: ["SmallMultiples"]
description: Small multiples show one chart for each region, service or product, all on one scale and with one cursor, so their shapes and sizes compare.
keywords: ["facet", "trellis", "panel chart"]
---

<script>
  import { AreaChart, BarChart, ChartReadout, ChartRuler, LineChart, SmallMultiples } from "carbon-components-svelte/viz";

  const REGIONS = [
    { region: "Frankfurt", base: 4100, takes: 0 },
    { region: "Dublin", base: 2300, takes: 2400 },
    { region: "Paris", base: 1900, takes: 1700 },
    { region: "Virginia", base: 3400, takes: 0 },
    { region: "São Paulo", base: 900, takes: 0 },
    { region: "Singapore", base: 1300, takes: 0 },
  ];
  const traffic = REGIONS.flatMap(({ region, base, takes }, r) =>
    Array.from({ length: 49 }, (_, i) => {
      const isDown = i > 22 && i < 33;
      const usual = base * (1 + Math.sin(i / 3 + r) * 0.04);
      const requests = region === "Frankfurt" && isDown ? 0 : usual + (isDown ? takes : 0);
      return { time: new Date(2026, 11, 14, 12, i * 5), region, requests: Math.round(requests) };
    }),
  );
  const orders = [
    { line: "Pumps", counts: [182, 204, 231, 268] },
    { line: "Valves", counts: [340, 322, 335, 351] },
    { line: "Seals", counts: [96, 118, 90, 74] },
  ].flatMap(({ line, counts }) => counts.map((count, i) => ({ quarter: `Q${i + 1}`, line, count })));
  const latest = traffic[traffic.length - 1].time;
  const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
</script>

## Basic

Import `SmallMultiples` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `facet` to what splits the rows, and put a chart in the slot. The slot gets the `rows` of one facet, a `yDomain` and an `xDomain` that all the charts share, and a `syncId` that joins their cursors. Pass all of them on to the chart.

[ChartReadout](/components/Chart#value-in-the-header) writes the value under the cursor beside each title, and the latest one while there is no cursor. A small chart has little room for a tooltip. The `actions` slot of `SmallMultiples` stands at the end of its title and gives the values a time. It gets the `x` under the cursor, or `null` without one: then write the latest time. The title stays on one line.

<SmallMultiples data={traffic} facet="region" x="time" y="requests" title="Requests a second" let:facet let:rows let:yDomain let:xDomain let:syncId>
  <LineChart data={rows} x="time" y="requests" title={facet} {yDomain} {xDomain} {syncId} height={160} legend={false} tooltip={false} points="hover">
    <ChartReadout slot="actions" />
    <ChartRuler />
  </LineChart>
  <svelte:fragment slot="actions" let:x>{clock.format(x ?? latest)}</svelte:fragment>
</SmallMultiples>

## Columns

Set `columns` to the most charts side by side, and `minColumnWidth` to how narrow one may get. Fewer stand side by side where there is no room, in a panel as on a phone. For two on a phone, set `minColumnWidth` to `"9rem"`.

<SmallMultiples data={traffic} facet="region" x="time" y="requests" columns={6} minColumnWidth="9rem" title="Requests a second" let:facet let:rows let:yDomain let:xDomain let:syncId>
  <AreaChart data={rows} x="time" y="requests" title={facet} {yDomain} {xDomain} {syncId} height={120} legend={false} tooltip={false}>
    <ChartReadout slot="actions" />
    <ChartRuler />
  </AreaChart>
</SmallMultiples>

## Tooltips

With more than one series in a chart, use its tooltip. It sits in a corner that the data leaves free. Set `tooltipAlign` to `"follow"` to put it beside the point.

<SmallMultiples data={traffic} facet="region" x="time" y="requests" title="Requests a second" let:facet let:rows let:yDomain let:xDomain let:syncId>
  <LineChart data={rows} x="time" y="requests" title={facet} {yDomain} {xDomain} {syncId} height={160} legend={false} points="hover" />
</SmallMultiples>

## A scale for each chart

Set `sharedY` to `false` where the shapes matter and the sizes don't. A small chart then looks as busy as a large one, so say so near the charts. To keep one scale but start it above zero, set `zero` to `false`.

<SmallMultiples data={traffic} facet="region" x="time" y="requests" sharedY={false} title="Requests a second, each on its own scale" let:facet let:rows let:xDomain let:syncId>
  <LineChart data={rows} x="time" y="requests" title={facet} {xDomain} {syncId} height={160} legend={false} tooltip={false} zero={false} points="hover">
    <ChartReadout slot="actions" />
    <ChartRuler />
  </LineChart>
</SmallMultiples>

## Bars

Leave out `xDomain` for bars, since each x has a place of its own. The shared `yDomain` spans single rows, so pass your own to a chart that stacks them.

<SmallMultiples data={orders} facet="line" y="count" title="Orders" let:facet let:rows let:yDomain let:syncId>
  <BarChart data={rows} x="quarter" y="count" title={facet} {yDomain} {syncId} height={160} legend={false} tooltip={false}>
    <ChartReadout slot="actions" />
  </BarChart>
</SmallMultiples>

## Accessibility

The group is a figure with `title` as its caption. Each chart in it keeps its own name, tab stop and data table.

The arrow keys move the cursor in all the charts. Only the focused one is announced.
