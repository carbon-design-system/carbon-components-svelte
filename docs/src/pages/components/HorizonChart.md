---
components: ["HorizonChart"]
description: Horizon chart shows many series over time in short rows, with the tall part of each folded down and drawn darker.
keywords: ["bands", "monitoring", "dense", "time series", "small multiples"]
---

<script>
  import { HorizonChart } from "carbon-components-svelte/viz";

  let seed = 11;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const machines = ["Press 3", "Press 4", "Press 5", "Welder", "Paint", "Oven", "Packing", "Compressor"];
  const power = machines.flatMap((machine, m) =>
    Array.from({ length: 193 }, (_, i) => {
      const hour = 6 + i / 12;
      const isIdle = hour > 12 + m / 4 && hour < 12.75 + m / 4;
      const isStopped = machine === "Press 4" && hour > 13.3 && hour < 15.7;
      const load = isStopped ? 3 : isIdle ? 18 : 60 + Math.sin(i / 14 + m) * 22;
      return {
        machine,
        time: new Date(2026, 11, 14, 0, hour * 60),
        kw: Math.round(load + random() * 12),
      };
    }),
  );
  const orders = ["Lisbon", "Porto", "Braga", "Faro"].flatMap((site, s) =>
    Array.from({ length: 52 }, (_, i) => ({
      site,
      week: i + 1,
      change: Math.round(Math.sin(i / 6 + s) * 30 + random() * 8),
    })),
  );
</script>

## Basic

Import `HorizonChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for about six to thirty series, to see when each was busy and which moved together. It takes a moment to learn. For fewer series, a [LineChart](/components/LineChart) for each, or one for all, is easier to read and shows exact differences.

Pass one entry per series and time. Each series is a row, cut into three layers that all start at the bottom of the row. The darker the color, the higher the value, and the legend says where the darkest ends.

<HorizonChart data={power} x="time" y="kw" series="machine" title="Power, kW" />

## Values below zero

They fold the same way, in `negativeHue`.

<HorizonChart data={orders} x="week" y="change" series="site" format={{ signDisplay: "exceptZero" }} title="Orders per week, change to the year before" />

## Layers

`bands` is the number of layers. More show finer differences and are harder to read. `max` is the value that fills all of them. Set it when two charts have to be compared.

<HorizonChart data={power} x="time" y="kw" series="machine" bands={2} max={120} title="Power, kW, in two layers" />

## Highlight

Set `highlight` to the series to talk about. The rest turn gray.

<HorizonChart data={power} x="time" y="kw" series="machine" highlight={["Press 4"]} title="Press 4 stopped for two hours" />

## Size

`rowHeight` is 28 pixels by default. The names take as much room as the longest needs, or `labelWidth` pixels. With the same `labelWidth` and `syncId`, charts of one period share their time axis and their cursor, as in [StateTimeline](/components/StateTimeline#one-time-axis-for-several-charts).

<HorizonChart data={power} x="time" y="kw" series="machine" rowHeight={20} title="Power, kW" />

## Toolbar

Set `toolbar` for a table view, downloads and fullscreen. The table has a row per time and a column per series.

<HorizonChart data={power} x="time" y="kw" series="machine" toolbar title="Power, kW" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per time. Each step reads the value of every series. Enter or Space selects, and Escape leaves the chart. The description says which series ends highest and which changed most. `summary` changes the words. Time runs left to right in every language.
