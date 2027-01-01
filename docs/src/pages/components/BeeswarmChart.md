---
components: ["BeeswarmChart"]
description: Beeswarm chart shows every single value of each group as a dot, side by side where they would cover each other.
keywords: ["distribution", "dot plot", "spread", "strip plot"]
---

<script>
  import { BeeswarmChart, ChartThreshold } from "carbon-components-svelte/viz";

  const scores = Object.entries({ Assembly: 66, Logistics: 58, Quality: 74, Office: 70 }).flatMap(
    ([team, middle], t) =>
      Array.from({ length: 34 }, (_, i) => {
        const at = ((i * 13 + t * 5) % 34) / 34 + 0.015;
        return { team, score: Math.round(middle + 5 * Math.log(at / (1 - at))) };
      }),
  );

  const runs = Object.entries({ Lint: 9, Build: 55, Deploy: 340 }).flatMap(([step, middle], s) =>
    Array.from({ length: 40 }, (_, i) => {
      const at = ((i * 17 + s * 7) % 40) / 40 + 0.0125;
      return { step, seconds: Math.round(middle * Math.sqrt(at / (1 - at)) * 10) / 10 };
    }),
  );
</script>

## Basic

Import `BeeswarmChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for groups of up to about 100 values, where each one counts. It is a ready-made composition of the [Chart](/components/Chart) parts. From about 100 values in a group, use a [BoxplotChart](/components/BoxplotChart).

Pass one row per value, with its group in `x` and the value in `y`.

<BeeswarmChart data={scores} x="team" y="score" title="Survey score by team" />

## Dot size

Set `radius` for larger or smaller dots. When a group is too full for its slot, the dots of all groups shrink together, so they stay comparable.

<BeeswarmChart data={scores} x="team" y="score" radius={5} title="Survey score by team" />

## Orientation

Set `orientation` to `"horizontal"` for long names, or for a narrow place.

<BeeswarmChart data={scores} x="team" y="score" orientation="horizontal" title="Survey score by team" />

## Log scale

Set `yScale` to `"log"` when the values span orders of magnitude, so that the small ones don't end up on one line. The axis has a tick at each power of ten. Zero and less have no place on it: they get no dot, and the statistics in the tooltip and the data table still count them.

<BeeswarmChart data={runs} x="step" y="seconds" yScale="log" title="Run time by step" yTitle="Seconds" />

## Thresholds

Other marks go in the default slot.

<BeeswarmChart data={scores} x="team" y="score" highlight={["Logistics"]} title="Half of Logistics is below the target">
  <ChartThreshold y={60} label="Target" />
</BeeswarmChart>

## Composition

`BeeswarmChart` is a `Chart` with a `ChartSwarm`, which takes the raw values of each group.

## Accessibility

The chart is one tab stop and works as a slider, with one step per group. A screen reader hears the five statistics of a group and not each dot, and the data table lists the same. See [Chart](/components/Chart#keyboard) for every key.
