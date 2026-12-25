---
components: ["Histogram"]
description: Histogram counts values into bins over a numeric axis, to show the shape of a distribution.
---

<script>
  import { ChartThreshold, Histogram } from "carbon-components-svelte/viz";

  // Skewed to the right, as latencies are.
  const requests = Array.from({ length: 1200 }, (_, i) => {
    const u = ((i * 7919) % 1200) / 1200 + 0.0004;
    return { latencyMs: Math.round(20 - 70 * Math.log(1 - u * 0.985)) };
  });
  const sorted = requests.map((row) => row.latencyMs).sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.5)];
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
</script>

## Basic

Import `Histogram` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Pass `data` and an `x`, a key or a function that reads the value. The values are counted into bins, whose bars touch because the axis has no gaps. In a table cell, use [MicroHistogram](/components/MicroHistogram).

<Histogram data={requests} x="latencyMs" title="Request latency" xTitle="Milliseconds" yTitle="Requests" />

## Bins

Set `bins` to about how many you want, or to a rule: `"sturges"`, or `"freedman-diaconis"`, which suits skewed data. The edges are round numbers, so the count may differ. Set `domain` to count over a fixed range.

<Histogram data={requests} x="latencyMs" bins={40} title="40 bins" height={220} />

<Histogram data={requests} x="latencyMs" bins={12} domain={[0, 600]} title="A fixed range" height={220} />

Set `bins` to a list of `{ x0, x1, count }` when a server does the counting. `data` and `x` are ignored then. Make the bins as wide as each other, since the eye compares their areas.

<Histogram
  bins={[
    { x0: 0, x1: 20, count: 14 },
    { x0: 20, x1: 40, count: 62 },
    { x0: 40, x1: 60, count: 118 },
    { x0: 60, x1: 80, count: 74 },
    { x0: 80, x1: 100, count: 21 },
  ]}
  title="Order value"
  xTitle="USD"
  height={220}
/>

## Markers

Set `markers` to the values to call out, such as percentiles. One outside the bins is not drawn. Other marks, such as [a threshold](/components/Chart#thresholds), go in the default slot.

<Histogram
  data={requests}
  x="latencyMs"
  bins={30}
  markers={[{ x: p50, label: "p50" }, { x: p95, label: "p95" }]}
  title="Request latency with percentiles"
  height={240}
>
  <ChartThreshold y={150} label="Alert volume" kind="warning" />
</Histogram>

## Words and color

`seriesLabel` names what is counted, `rangeFormat` writes the range of a bin, and `yFormat` writes a count. Set `color` to a semantic name, a categorical index from 1 to 14, a viz token name, or any CSS color.

<Histogram
  data={requests}
  x="latencyMs"
  seriesLabel="Requests"
  rangeFormat={(from, to) => `${from} to ${to} ms`}
  color="neutral"
  title="Request latency"
  height={220}
/>

## Data table and export

Set `toolbar` to add buttons that swap the chart for a table of the bins, download the plot as a PNG or the bins as CSV, and show the chart fullscreen.

<Histogram data={requests} x="latencyMs" seriesLabel="Requests" title="Request latency" toolbar={{ filename: "request-latency" }} height={220} />

## Composition

`Histogram` is a [Chart](/components/Chart) with the `ChartBins` mark, and takes the other props of a chart too, such as `subtitle`, `yScale`, or `keyboard`. `ChartBins` draws any rows with an `x0` and an `x1`, so compose your own chart for what the preset doesn't cover.

## Accessibility

The chart is one tab stop and works as a slider, with one step per bin, empty ones too. See [Chart](/components/Chart#keyboard) for every key. A bin is read with its range and its count, such as "40–60: Count 118". The focused bin keeps its color and the others fade.
