---
components: ["RidgelineChart"]
description: Ridgeline chart shows how the spread of values moves from row to row, such as from week to week, with a curve per row.
keywords: ["joy plot", "joyplot", "density", "distribution", "spread"]
---

<script>
  import { RidgelineChart } from "carbon-components-svelte/viz";

  let seed = 7;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const around = (/** @type {number} */ middle, /** @type {number} */ reach) =>
    Math.round(
      (middle + reach * Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random())) * 10,
    ) / 10;

  const cycles = ["Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7", "Dec 14"].flatMap((week, w) =>
    Array.from({ length: 160 }, (_, i) => ({
      week,
      seconds: around(w > 3 && i % 4 === 0 ? 48 : 41, 1.3),
    })),
  );
  const waits = Object.entries({ Gdańsk: 3, Lyon: 9, Osaka: 6 }).flatMap(([site, mean]) =>
    Array.from({ length: 120 }, () => ({
      site,
      minutes: Math.round(-mean * Math.log(random()) * 10) / 10,
    })),
  );
</script>

## Basic

Import `RidgelineChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for four to about twenty rows in an order, such as weeks, when the shape changes along the way. When the median says enough, use a [LineChart](/components/LineChart). For a few groups without an order, use a [ViolinPlot](/components/ViolinPlot).

Pass one entry per value, with the value in `x` and the name of its row in `series`. The line in each ridge is the median.

<RidgelineChart data={cycles} x="seconds" series="week" title="Cycle time by week, seconds" />

A ridge is as high as its values are common, on the same scale in every row. A narrow ridge is therefore higher than a wide one. A row of fewer than five values has no shape, so its values are drawn as dots.

## Order

Rows keep the order of the data. Set `order="median"` to put the lowest median first, where the rows have no order of their own. `xTitle` names the axis.

<RidgelineChart data={waits} x="minutes" series="site" order="median" title="Waiting time by site" xTitle="Minutes in line" />

A curve does not cross zero when no value does.

## Highlight

Set `highlight` to the rows to talk about. The rest turn gray.

<RidgelineChart data={cycles} x="seconds" series="week" highlight={["Dec 7", "Dec 14"]} title="A second peak since December 7" />

Set `colorBy="series"` to give each row its own color, where the same names have colors elsewhere on the page.

## Smoothness

`bandwidth` is how far around a value the curve counts others, in units of the data. The default suits most data. A larger one hides peaks, and a smaller one shows some that mean nothing.

<RidgelineChart data={cycles} x="seconds" series="week" bandwidth={2.5} title="Too smooth: the second peak is gone" />

## Size

`rowHeight` is the height of a row, and `overlap` how far a ridge may rise into the row above, as a part of a row. With `overlap={0}`, no ridge covers another. While there is no data, the chart keeps room for `placeholderRows` rows.

<RidgelineChart data={waits} x="minutes" series="site" rowHeight={48} overlap={0} title="Waiting time by site, minutes" />

## Toolbar

Set `toolbar` for a table view, downloads and fullscreen. The table lists the median, the peak and the number of values of each row.

<RidgelineChart data={cycles} x="seconds" series="week" toolbar title="Cycle time by week, seconds" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per row. Enter or Space selects, and Escape leaves the row. Each row is read with its median, its peak and its number of values. The description says the highest and the lowest median. `headerLabels` and `summary` change the words. A second peak is not read, so say it in the `title`.
