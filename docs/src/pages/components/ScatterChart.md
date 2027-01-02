---
components: ["ScatterChart"]
description: Scatter chart plots two measures against each other to show how they relate, and becomes a bubble chart when a third sets the size of each point.
---

<script>
  import { ChartThreshold, ChartTrend, ScatterChart } from "carbon-components-svelte/viz";

  const TIERS = ["Standard", "Compute", "Memory"];
  const instances = Array.from({ length: 90 }, (_, i) => {
    const t = i % 3;
    const u = ((i * 7919) % 97) / 97;
    const v = ((i * 104729) % 89) / 89;
    const cpu = Math.round(12 + u * 80);
    return {
      name: `${TIERS[t][0].toLowerCase()}-${String(i).padStart(2, "0")}`,
      tier: TIERS[t],
      cpu,
      latency: Math.round(40 + cpu * (1.2 + t * 0.9) + v * 70),
      cost: Math.round((20 + u * 60) * (1 + t) * (0.6 + v)),
    };
  });
  const few = instances.filter((_, i) => i % 4 === 0);
  const many = Array.from({ length: 12000 }, (_, i) => {
    const u = ((i * 7919) % 9973) / 9973;
    const v = ((i * 104729) % 9967) / 9967;
    return { cpu: u * 100, latency: 30 + u * 120 + v * v * 160 };
  });
</script>

## Basic

Import `ScatterChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Name the two measures with `x` and `y`, and color by group with `series`. Neither axis is forced to zero, and both round out to tick values. Points are translucent, so a pile of them reads darker than one.

<ScatterChart data={instances} x="cpu" y="latency" series="tier" title="Latency against CPU" xTitle="CPU %" yTitle="Latency (ms)" />

## Bubble

Set `size` to a third measure. The area of a circle follows the value, because a radius that followed it would overstate large values. `sizeRange` sets the smallest and largest radius, `sizeLabel` names the size in the tooltip, and `sizeFormat` writes it. Larger bubbles are drawn first, so smaller ones stay on top.

<ScatterChart
  data={few}
  x="cpu"
  y="latency"
  series="tier"
  size="cost"
  sizeLabel="Cost"
  sizeFormat={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  title="Latency against CPU, sized by cost"
  xTitle="CPU %"
  yTitle="Latency (ms)"
/>

## Labels

Set `label` to the field that names a point and `labels` to `"auto"` to write the names that fit. `"all"` writes every one, also where they overlap. A chart of more than 300 points has no labels.

<ScatterChart data={few} x="cpu" y="latency" series="tier" label="name" labels="auto" title="Named instances" height={260} />

## Symbols

Set `symbols` to `"auto"` for a symbol per series, or map a series to `"circle"`, `"ring"`, `"square"`, `"triangle"`, `"diamond"`, `"cross"`, or `"star"`. The legend shows the same symbols, so series tell apart without color.

<ScatterChart data={few} x="cpu" y="latency" series="tier" symbols="auto" title="A symbol per tier" height={260} />

## Thresholds and marks

Other marks go in the default slot, over the axes and under the pointer. Marks in the `below` slot are drawn before the points.

<ScatterChart data={instances} x="cpu" y="latency" series="tier" title="Latency against CPU, with the objective" height={260}>
  <ChartThreshold y={250} label="Objective" />
</ScatterChart>

## Trend

`ChartTrend` draws the line that fits the points best. Its `label` can say how much of the spread the line explains. Draw it only where it says something: points that form no line need none.

<ScatterChart data={instances.filter((row) => row.tier === "Memory")} x="cpu" y="latency" title="Latency rises with CPU" height={260}>
  <ChartTrend label={({ r2 }) => `R² ${r2.toFixed(2)}`} />
</ScatterChart>

[Chart](/components/Chart#trend-and-quadrants) has more marks to read a scatter with, such as names for its four quadrants.

## Many points

Past `canvasThreshold`, 5,000 points by default, the points are painted on a canvas behind the chart, since an element for each costs more to lay out. Hover, the keyboard, the tooltip, the legend, the data table, and image export work the same. Set `renderer` to `"canvas"` or `"svg"` to decide yourself.

When there are so many that they cover each other, count them in cells with a [ChartHexbin](/components/Chart#many-points).

A server renders the axes, and the painted points come when the page hydrates.

<ScatterChart data={many} x="cpu" y="latency" radius={2} title="Latency against CPU, 12,000 requests" xTitle="CPU %" yTitle="Latency (ms)" height={260} />

## Data table and export

Set `toolbar` to add buttons that swap the chart for a table of every value, download the plot as a PNG or the points as CSV, and show the chart fullscreen.

<ScatterChart data={few} x="cpu" y="latency" series="tier" title="Latency against CPU" toolbar={{ filename: "latency-against-cpu" }} height={240} />

## Accessibility

The chart is one tab stop and works as a slider, with one step per point from left to right. See [Chart](/components/Chart#keyboard) for every key. Each point is read with its x, its series, and its y, such as "48: Compute 172". The focused point is filled and the others fade. The description says how many points there are and how far they reach along both axes, which it calls by `xTitle` and `yTitle`, or else by their fields. `summary` changes the words.

Hover follows the nearest point within 32 pixels, so a small point doesn't have to be hit.
