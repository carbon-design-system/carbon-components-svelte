---
components: ["ForestPlot"]
description: Forest plot compares estimates that aren't certain, with the range of each row and the line where there is no effect.
keywords: ["confidence interval", "effect", "experiment", "meta-analysis", "a/b test"]
---

<script>
  import { ForestPlot } from "carbon-components-svelte/viz";

  const trials = [
    { trial: "New seals", change: -2.4, lo: -3.1, hi: -1.7, parts: 420 },
    { trial: "Oil at 45 °C", change: -1.6, lo: -2.2, hi: -1, parts: 510 },
    { trial: "Shorter stroke", change: -0.9, lo: -2, hi: 0.2, parts: 90 },
    { trial: "Second operator", change: -0.3, lo: -0.9, hi: 0.3, parts: 300 },
    { trial: "Slower feed", change: 0.8, lo: 0.2, hi: 1.4, parts: 280 },
  ];
  const studies = [
    { site: "Lyon", ratio: 0.72, lo: 0.51, hi: 1.02, castings: 240 },
    { site: "Osaka", ratio: 0.64, lo: 0.49, hi: 0.83, castings: 610 },
    { site: "Tacoma", ratio: 0.91, lo: 0.7, hi: 1.18, castings: 480 },
    { site: "Gdańsk", ratio: 0.58, lo: 0.36, hi: 0.94, castings: 150 },
  ];
</script>

## Basic

Import `ForestPlot` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to see which results are certain, such as those of trials or A/B tests. For values without a range, use a [BarChart](/components/BarChart). For totals or means that start at zero, use a [BarChart](/components/BarChart) with [error bars](/components/Chart#spread).

Pass one row per trial, with its `label`, its `estimate`, and the ends of its range in `lo` and `hi`. `nullValue` is the value of no effect: 0 for a difference. The marker is filled where the range leaves it out, and open where the range holds it.

<ForestPlot data={trials} label="trial" estimate="change" lo="lo" hi="hi" nullValue={0} format={{ signDisplay: "exceptZero" }} title="Trials, change in seconds" />

Say in the `title` or the `subtitle` what the range is, such as 95% confidence.

## Weight

Set `weight` to what an estimate rests on, such as the number of parts. The area of a marker follows it.

<ForestPlot data={trials} label="trial" estimate="change" lo="lo" hi="hi" weight="parts" nullValue={0} title="Trials by number of parts" />

## Ratio and overall

A ratio has no effect at 1. With `scale="log"`, half and twice are the same distance from it. Pass the estimate of all rows together as `overall`. The chart does not calculate it.

<ForestPlot data={studies} label="site" estimate="ratio" lo="lo" hi="hi" weight="castings" scale="log" nullValue={1} overall={{ estimate: 0.72, lo: 0.6, hi: 0.86 }} title="Failures with the new alloy" subtitle="Times those with the old one, 95% confidence" />

## Highlight

Set `highlight` to the labels to talk about. The markers of the rest turn gray.

<ForestPlot data={trials} label="trial" estimate="change" lo="lo" hi="hi" nullValue={0} highlight={["New seals"]} title="New seals help most" />

## Size

`rowHeight` is the height of a row. The names and the values take the room they need, up to 40% of the width for the names. Set `labelWidth` or `valueWidth` for a fixed one, such as to line up two charts. `valueWidth={0}` leaves the values out. Where the plot would get less than 160 pixels, only the estimate is written, and then the names are shortened. The tooltip has both in full.

<ForestPlot data={trials} label="trial" estimate="change" lo="lo" hi="hi" nullValue={0} rowHeight={24} valueWidth={0} title="Trials, change in seconds" />

## Toolbar

Set `toolbar` for a table view, downloads and fullscreen.

<ForestPlot data={trials} label="trial" estimate="change" lo="lo" hi="hi" weight="parts" nullValue={0} toolbar title="Trials, change in seconds" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per row. Enter or Space selects, and Escape leaves the row. Each row is read with its estimate, its range, and whether the range holds the value of no effect, such as "Shorter stroke: −0.9, −2.0 to 0.2, includes 0". The description has the highest and the lowest estimate, and the overall row. `words` and `summary` change the words.
