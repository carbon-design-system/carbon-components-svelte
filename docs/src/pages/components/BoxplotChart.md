---
components: ["BoxplotChart"]
description: Boxplot chart shows how the values of each group spread, with the median, the quartiles, and what lies far outside them.
keywords: ["box and whisker", "distribution", "outliers", "quartiles", "spread"]
---

<script>
  import { BoxplotChart, ChartThreshold } from "carbon-components-svelte/viz";

  const cycles = Object.entries({
    Bracket: [39, 1.4],
    Housing: [44, 2.6],
    "Cover plate": [41, 1.8],
    Flange: [47, 3.4],
  }).flatMap(([part, [middle, reach]]) =>
    Array.from({ length: 90 }, (_, i) => {
      const at = ((i * 61) % 90) / 90 + 0.005;
      return { part, seconds: Math.round((middle + reach * 0.55 * Math.log(at / (1 - at))) * 10) / 10 };
    }),
  );
</script>

## Basic

Import `BoxplotChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to compare how groups spread, not only their middle. It is a ready-made composition of the [Chart](/components/Chart) parts. A box hides how many values there are, so under about 50 in a group use a [BeeswarmChart](/components/BeeswarmChart). It also hides a second peak, which a [ViolinPlot](/components/ViolinPlot) shows.

Pass one row per value, with its group in `x` and the value in `y`. The box goes from the lower to the upper quartile, with a line at the median. The whiskers end at the last value within 1.5 times the length of the box, and a circle marks each value beyond them.

<BoxplotChart data={cycles} x="part" y="seconds" title="Cycle time by part, seconds" />

## Orientation

Set `orientation` to `"horizontal"` for long names or many groups.

<BoxplotChart data={cycles} x="part" y="seconds" orientation="horizontal" title="Cycle time by part, seconds" />

## Highlight

Set `highlight` to the groups to talk about. The rest turn gray.

<BoxplotChart data={cycles} x="part" y="seconds" highlight={["Flange"]} title="Flanges take longest, and vary most" />

## Thresholds

Other marks go in the default slot.

<BoxplotChart data={cycles} x="part" y="seconds" title="Cycle time against the target, seconds">
  <ChartThreshold y={45} label="Target" labelAlign="start" />
</BoxplotChart>

## Data table and export

Set `toolbar` to show the data as a table and to download it. Both have the five statistics of each group, and `statLabels` takes your own names for them.

<BoxplotChart data={cycles} x="part" y="seconds" toolbar title="Cycle time by part, seconds" />

## Composition

`BoxplotChart` is a `Chart` with a `ChartBoxes`. To place boxes in a chart of your own, pass what `boxStats` finds in the values of each group.

## Accessibility

The chart is one tab stop and works as a slider, with one step per group. The Up and Down arrow keys go through the statistics of a group. See [Chart](/components/Chart#keyboard) for every key. A screen reader hears the highest and the lowest median, and `summary` takes your own words for them.
