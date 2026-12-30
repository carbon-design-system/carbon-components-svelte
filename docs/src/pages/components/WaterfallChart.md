---
components: ["WaterfallChart"]
description: Waterfall chart shows how a total becomes another one, with a floating bar for each change between them.
keywords: ["bridge", "change", "contribution", "profit and loss"]
---

<script>
  import { WaterfallChart } from "carbon-components-svelte/viz";

  const cost = [
    { step: "2025", change: 41.2 },
    { step: "Wages", change: 2.1 },
    { step: "Freight", change: 1.4 },
    { step: "Material", change: 0.5 },
    { step: "Energy", change: -0.9 },
    { step: "Automation", change: -2.6 },
    { step: "Scrap", change: -0.6 },
    { step: "2026" },
  ];
  const cash = [
    { step: "Opening", change: 420 },
    { step: "Operations", change: 210 },
    { step: "Investing", change: -760 },
    { step: "Before financing" },
    { step: "Financing", change: 350 },
    { step: "Exchange rates", change: -25 },
    { step: "Closing" },
  ];
</script>

## Basic

Import `WaterfallChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to show what moved a total. It is a ready-made composition of the [Chart](/components/Chart) parts. When the parts don't add up to a total, use a [BarChart](/components/BarChart).

Pass one row per step, with its name in `x` and its change in `y`. Name the steps that are totals in `totals`. Their bar stands on zero, and says what the steps before it add up to, so a total needs no value of its own. The first one does, to start from.

A rise is green and a fall is red. Set `positive` to `"down"` where less is better, as it is for cost.

<WaterfallChart data={cost} x="step" y="change" totals={["2025", "2026"]} positive="down" title="Operating cost, € million" />

## Small changes

Beside a large total, changes are slivers. Set `zero` to `false` to start the axis near them. The totals are then cut, since their length no longer says how large they are.

<WaterfallChart data={cost} x="step" y="change" totals={["2025", "2026"]} positive="down" zero={false} title="Operating cost, € million" />

## Subtotals

A total can also stand between other steps, and be below zero.

<WaterfallChart data={cash} x="step" y="change" totals={["Opening", "Before financing", "Closing"]} title="Cash flow, USD thousands" />

## Orientation

Set `orientation` to `"horizontal"` for long names, or for a narrow place.

<WaterfallChart data={cash} x="step" y="change" totals={["Opening", "Before financing", "Closing"]} orientation="horizontal" title="Cash flow, USD thousands" />

## Highlight

Set `highlight` to the steps to talk about. The rest turn gray.

<WaterfallChart data={cost} x="step" y="change" totals={["2025", "2026"]} positive="down" zero={false} highlight={["Automation"]} title="Automation saves € 2.6 million" />

## Composition

`WaterfallChart` is a `Chart` with `yDomain="marks"` and a `ChartWaterfall`, which draws the first series. Compose them by hand to add other marks.

## Accessibility

The chart is one tab stop and works as a slider, with one step per bar. See [Chart](/components/Chart#keyboard) for every key. A screen reader hears the largest rise and the largest fall, and `summary` takes your own words for them. Every value has its sign, so a rise and a fall differ without color. The data table lists the changes and the totals.
