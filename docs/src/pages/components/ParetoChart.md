---
components: ["ParetoChart"]
description: Pareto chart ranks causes by size and runs their share up to 100%, so that the few that make up most stand out.
keywords: ["80/20", "cumulative", "root cause", "quality"]
---

<script>
  import { ParetoChart } from "carbon-components-svelte/viz";

  const complaints = [
    { cause: "Papers", count: 64 },
    { cause: "Damaged", count: 188 },
    { cause: "Late delivery", count: 412 },
    { cause: "Other", count: 29 },
    { cause: "Wrong part", count: 121 },
    { cause: "Billing", count: 41 },
  ];
</script>

## Basic

Import `ParetoChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to find the few causes that make up most of a problem. It is a ready-made composition of the [Chart](/components/Chart) parts. When the running share doesn't matter, use [RankBars](/components/RankBars).

Pass one row per category, in any order: the chart sorts them, and sums the rows of one category. The line is the share of the total up to each bar. The blue bars make up 80% of it.

<ParetoChart data={complaints} x="cause" y="count" title="Complaints by cause" valueLabel="Complaints" />

## Threshold

Set `threshold` to another share, and `thresholdLabel` to name it.

<ParetoChart data={complaints} x="cause" y="count" title="Complaints by cause" valueLabel="Complaints" threshold={0.5} thresholdLabel="Half" />

## Labels

`valueLabel` names the bars and `cumulativeLabel` the line, in the legend, the tooltip and the table.

<ParetoChart data={complaints} x="cause" y="count" title="Réclamations par cause" valueLabel="Réclamations" cumulativeLabel="Part cumulée" />

## Highlight

Set `highlight` to color other bars than those up to the threshold.

<ParetoChart data={complaints} x="cause" y="count" title="Damaged parts, 22% of complaints" valueLabel="Complaints" highlight={["Damaged"]} />

## Accessibility

The chart is one tab stop and works as a slider, with one step per category. See [Chart](/components/Chart#keyboard) for every key. Each category is read with its value and the share so far, such as "Damaged: Complaints 188, Cumulative 70%". The names of the highlighted bars are bold, so they stand out without color. The description says the largest category and how much the first ones make up, such as "The first 3 make up 84%." `summary` changes the words. The data table lists both columns.
