---
components: ["ViolinPlot"]
description: Violin plot shows the shape of each group, wide where many values are, with the median and the quartiles inside.
keywords: ["density", "distribution", "spread"]
---

<script>
  import { ViolinPlot } from "carbon-components-svelte/viz";

  const cycles = Object.entries({ "Press 3": [41, 52], "Press 4": [43, 50], "Press 5": [44, 44] }).flatMap(
    ([press, [cold, warm]]) =>
      Array.from({ length: 120 }, (_, i) => {
        const at = ((i * 49) % 120) / 120 + 0.004;
        const middle = i % 3 === 0 ? warm : cold;
        return { press, seconds: Math.round((middle + 0.9 * Math.log(at / (1 - at))) * 10) / 10 };
      }),
  );
</script>

## Basic

Import `ViolinPlot` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when a group may have more than one peak, such as parts from a cold and a warm machine. It is a ready-made composition of the [Chart](/components/Chart) parts. With one peak, a [BoxplotChart](/components/BoxplotChart) says the same and is easier to read. For many rows in an order, such as weeks, use a [RidgelineChart](/components/RidgelineChart).

Pass one row per value, with its group in `x` and the value in `y`. A shape ends at the lowest and the highest value. All shapes share one scale, so equal areas are equal shares of a group. The bar inside goes from the lower to the upper quartile, with a dot at the median. A group of fewer than five values has no shape, so its values are drawn as dots.

<ViolinPlot data={cycles} x="press" y="seconds" title="Cycle time by press, seconds" />

## Smoothing

Set `bandwidth` to how far one value reaches, in the unit of the data. A small one shows noise, and a large one hides a second peak.

<ViolinPlot data={cycles} x="press" y="seconds" bandwidth={4} title="Too smooth: the second peak is gone" />

## Shape only

Set `inner` to `false` to leave out the median and the quartiles.

<ViolinPlot data={cycles} x="press" y="seconds" inner={false} title="Cycle time by press, seconds" />

## Orientation

Set `orientation` to `"horizontal"` for long names, or for a narrow place.

<ViolinPlot data={cycles} x="press" y="seconds" orientation="horizontal" title="Cycle time by press, seconds" />

## Composition

`ViolinPlot` is a `Chart` with a `ChartViolins`. To place violins in a chart of your own, pass the raw values of each group with the quartiles that `boxStats` finds in them.

## Accessibility

The chart is one tab stop and works as a slider, with one step per group. A screen reader hears the five statistics of a group, and the data table lists the same. Neither tells of a second peak, so say it in the `title` or the `description`. See [Chart](/components/Chart#keyboard) for every key.
