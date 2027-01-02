---
components: ["DumbbellChart"]
description: Dumbbell chart shows how far apart two values of each category are, as a ring and a dot joined by a bar.
keywords: ["before and after", "gap", "range", "dot plot"]
---

<script>
  import { DumbbellChart } from "carbon-components-svelte/viz";

  const lead = Object.entries({
    Bearings: [21, 12],
    Castings: [34, 29],
    Cables: [9, 14],
    Motors: [41, 26],
    Seals: [16, 11],
  }).flatMap(([part, days]) => days.map((value, i) => ({ part, year: `${2025 + i}`, days: value })));
</script>

## Basic

Import `DumbbellChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to show how far apart two values are, in many categories: before and after, plan and actual, the lowest and the highest. It is a ready-made composition of the [Chart](/components/Chart) parts. For a single pair, use a [ComparisonBar](/components/ComparisonBar).

Pass one row per category and series. The first series is a gray ring and the second a blue dot, so the bar shows how far the value went, and which way. The axis starts near the values, not at zero, because only the gap is compared.

<DumbbellChart data={lead} x="part" y="days" series="year" title="Lead time, days" />

## Series

Set `from` and `to` to choose the two series, or to turn them around.

<DumbbellChart data={lead} x="part" y="days" series="year" from="2026" to="2025" title="Back to 2025" height={240} />

## Orientation

Set `orientation` to `"vertical"` to list the categories along the bottom.

<DumbbellChart data={lead} x="part" y="days" series="year" orientation="vertical" title="Lead time, days" height={240} />

## Highlight

Set `highlight` to the categories to talk about. The rest turn gray.

<DumbbellChart data={lead} x="part" y="days" series="year" highlight={["Motors"]} title="Motors arrive 15 days sooner" height={240} />

## Composition

`DumbbellChart` is a `Chart` with `zero={false}` and a `ChartDumbbells`. Compose them by hand to add other marks.

## Accessibility

The chart is one tab stop and works as a slider, with one step per category. See [Chart](/components/Chart#keyboard) for every key. Each category is read with both values, such as "Motors: 2025 41, 2026 26". The ring and the dot tell the ends apart without color, in the legend too. The description says the largest rise and the largest fall, and `summary` changes the words. The data table lists both values.
