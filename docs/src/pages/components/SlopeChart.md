---
components: ["SlopeChart"]
description: Slope chart shows who went up and who went down between two points in time, with a line for each and its value at both ends.
keywords: ["before and after", "change", "comparison", "slopegraph"]
---

<script>
  import { SlopeChart } from "carbon-components-svelte/viz";

  const scrap = Object.entries({
    Gdańsk: [4.1, 2.6],
    Lyon: [3.2, 3.4],
    Monterrey: [5.3, 4.7],
    Osaka: [1.9, 1.8],
    "São Paulo": [4.6, 5.8],
    Tacoma: [2.8, 2.8],
  }).flatMap(([site, rates]) =>
    rates.map((rate, i) => ({ site, year: String(2025 + i), rate })),
  );
  const percent = (value) => `${value.toFixed(1)}%`;

  let selected = "Lyon";
</script>

## Basic

Import `SlopeChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for five to ten lines between two points in time. From three points on, use a [LineChart](/components/LineChart). When the size of each gap matters more than who overtakes whom, use a [DumbbellChart](/components/DumbbellChart).

Pass one row per series and period, with the period in `x`, the value in `y` and the name of the line in `series`. The first two periods in the data are compared. Set `periods` to choose others, or their order.

The scale runs from the lowest value to the highest, since each value is written beside its dot. Set `zero` to start it at zero.

<SlopeChart data={scrap} x="year" y="rate" series="site" format={percent} title="Scrap rate by site" />

## Highlight

Set `highlight` to the lines to talk about. The rest turn gray.

<SlopeChart data={scrap} x="year" y="rate" series="site" format={percent} highlight={["São Paulo"]} title="São Paulo scraps more than last year" />

## Better or worse

Set `colorBy` to `"direction"` for a green line where the value went the good way and a red one where it did not. Set `positive` to `"down"` where less is better.

<SlopeChart data={scrap} x="year" y="rate" series="site" format={percent} colorBy="direction" positive="down" title="Scrap rate by site" />

## Selection

A click selects a line, and another one clears it. Bind to `selected`, or listen to `select`, which has both rows of the line.

<SlopeChart data={scrap} x="year" y="rate" series="site" format={percent} bind:selected title="Pick a site" />

## Toolbar

Set `toolbar` to `true` to show the values as a table and to download them. The table has a column for the change.

<SlopeChart data={scrap} x="year" y="rate" series="site" format={percent} toolbar title="Scrap rate by site" />

## Names

Names take as much room as the longest one, and up to 40% of the width. A longer name ends in an ellipsis. Set `labelWidth` for a room of your own, such as the same one in two charts. Pass `label` where the name of a line is not its key.

<SlopeChart data={scrap} x="year" y="rate" series="site" label={(row) => `Plant ${row.site}`} format={percent} labelWidth={160} title="Scrap rate by site" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per line from the top of the first column down. Enter or Space selects, and Escape leaves the line. Each line is read with both values and the change, such as "Lyon: 3.2% 2025, 3.4% 2026, +0.2%". A description says how many lines there are, and the largest rise and fall. `summary` changes its words, and `headerLabels` those of the table. Every line has its name at both ends, so no color is needed to tell them apart.
