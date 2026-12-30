---
components: ["LollipopChart"]
description: Lollipop chart ranks many values with a thin line and a dot each, where as many bars would be too heavy.
keywords: ["ranking", "dot plot", "bar"]
---

<script>
  import { LollipopChart } from "carbon-components-svelte/viz";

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
    Seals: 17,
  }).map(([part, days]) => ({ part, days }));
  const change = stock.map(({ part, days }, i) => ({ part, days: [12, -8, 21, -15, 6, 9, -4, -11, 3, 7][i] }));
</script>

## Basic

Import `LollipopChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to rank many values. It is a ready-made composition of the [Chart](/components/Chart) parts. Up to about eight values, a [BarChart](/components/BarChart) is easier to read.

Pass one row per category, sorted by value. The length of a line encodes the value, so the axis includes zero. Set `orientation` to `"horizontal"` to list the names down the side.

<LollipopChart data={stock} x="part" y="days" orientation="horizontal" title="Days of stock" height={320} />

## Vertical

<LollipopChart data={stock} x="part" y="days" title="Days of stock" />

## Negative values

A value below zero goes the other way.

<LollipopChart data={change} x="part" y="days" title="Change in days of stock" />

## Highlight

Set `highlight` to the categories to talk about. The rest turn gray.

<LollipopChart data={stock} x="part" y="days" orientation="horizontal" highlight={["Seals"]} title="Seals last 17 days" height={320} />

## Size

Set `radius` for the dot.

<LollipopChart data={stock} x="part" y="days" radius={3} title="Days of stock" height={220} />

## Composition

`LollipopChart` is a `Chart` with `zero` and a `ChartLollipops`, which takes the place of `ChartBars`. Compose them by hand to add other marks.

## Accessibility

The chart is one tab stop and works as a slider, with one step per category. See [Chart](/components/Chart#keyboard) for every key. Each category is read with its value, such as "Pumps: 88". The data table lists every value.
