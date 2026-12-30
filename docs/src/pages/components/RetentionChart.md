---
components: ["RetentionChart"]
description: Retention chart shows which part of each group is still there after some time, with a line per group.
keywords: ["cohort", "churn", "returning", "loyalty", "survival"]
---

<script>
  import { RetentionChart } from "carbon-components-svelte/viz";

  const KEPT = [1, 0.73, 0.6, 0.52, 0.48, 0.45, 0.43];
  const groups = [
    { quarter: "2025 Q3", more: 0, count: 7 },
    { quarter: "2025 Q4", more: -0.02, count: 7 },
    { quarter: "2026 Q1", more: 0.03, count: 5 },
    { quarter: "2026 Q2", more: 0.08, count: 3 },
  ];
  const orders = groups.flatMap(({ quarter, more, count }) =>
    KEPT.slice(0, count).map((share, i) => ({
      quarter,
      month: i * 2,
      share: i === 0 ? 1 : share + more,
    })),
  );
</script>

## Basic

Import `RetentionChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to see who comes back, such as the customers of a quarter who order again, and whether later groups stay longer. From about six groups, the lines cover each other: use a [Heatmap](/components/Heatmap) with a row per group.

Pass one entry per group and time. `x` is the time since the start, `y` the share that came back, from 0 to 1, and `series` the group. The axis always runs from 0% to 100%. Every value has a point, since only those were measured. A young group has a short line.

<RetentionChart data={orders} x="month" y="share" series="quarter" title="Customers who ordered again" xTitle="Months since the first order" />

## Baseline

Set `baseline` to a share to compare with, such as a target or the average, and `baselineLabel` to its name.

<RetentionChart data={orders} x="month" y="share" series="quarter" baseline={0.5} baselineLabel="Target" title="Customers who ordered again" xTitle="Months since the first order" />

## Highlight

Set `highlight` to the groups to talk about. The rest turn gray.

<RetentionChart data={orders} x="month" y="share" series="quarter" highlight={["2026 Q2"]} title="Customers from the second quarter come back more often" xTitle="Months since the first order" />

## Toolbar

Set `toolbar` for a table view, downloads and fullscreen. All other props of [LineChart](/components/LineChart) work too.

<RetentionChart data={orders} x="month" y="share" series="quarter" toolbar title="Customers who ordered again" xTitle="Months since the first order" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per time. Each step reads the share of every group. The description says which group ends highest, which changed most, and the baseline. `summary` changes the words.
