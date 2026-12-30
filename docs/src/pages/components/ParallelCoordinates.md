---
components: ["ParallelCoordinates"]
description: Parallel coordinates draw one axis per measure, each with its own scale, and one line per row, to find rows that fit on every measure.
keywords: ["multivariate", "dimensions", "brush", "filter", "compare"]
---

<script>
  import { ParallelCoordinates } from "carbon-components-svelte/viz";

  /** @type {Array<[string, string, number, number, number, number]>} */
  const rows = [
    ["Halden", "Road", 17.4, 1.9, 5.5, 7], ["Brevik", "Road", 20.2, 3.4, 4.8, 6.7],
    ["Sorano", "Road", 23.1, 2.3, 6.9, 8], ["Kestrel", "Road", 16, 3.6, 2.3, 7.4],
    ["Marlow", "Road", 22.2, 1.5, 4.8, 6.3], ["Tessin", "Road", 17, 2.8, 6, 6.7],
    ["Volare", "Road", 19.4, 4.1, 4.3, 5.8], ["Nordweg", "Road", 22.7, 3, 2.4, 6.8],
    ["Alpina Rail", "Rail", 16.9, 4.9, 3.7, 1.1], ["Meridian", "Rail", 11.4, 4.6, 4.8, 2.2],
    ["Bohemia Rail", "Rail", 11.7, 4.9, 6.1, 2.5], ["Adria", "Rail", 12.8, 5.8, 1.7, 2],
    ["Corvus", "Rail", 13.5, 5.5, 1.1, 3.1], ["Ibex", "Rail", 13.8, 4.5, 3.3, 1.4],
    ["Pelago", "Sea", 5.9, 9.2, 4.9, 1], ["Biscay", "Sea", 12.2, 10.9, 6.7, 2.5],
    ["Skagen", "Sea", 1.2, 7.3, 3.2, 0.5], ["Levant", "Sea", 6.1, 8.6, 8.5, 0.9],
    ["Atlas Sea", "Sea", 2, 11.4, 7.1, 0.9], ["Boreal", "Sea", 1.7, 9.2, 6.9, 0.8],
  ];
  const carriers = rows.map(([carrier, kind, price, days, late, co2]) => ({
    carrier, kind, price, days, late, co2,
  }));
  /** @type {Array<{ key: string; label: string; domain?: [number, number]; format?: (value: number) => string }>} */
  const dimensions = [
    { key: "price", label: "€/100 kg", domain: [0, 25] },
    { key: "days", label: "Days" },
    { key: "late", label: "Late", format: (value) => `${value}%` },
    { key: "co2", label: "CO₂", format: (value) => `${value} kg` },
  ];

  /** @type {Record<string, [number, number]>} */
  let brushes = { late: [0, 5] };
  let kept = carriers.filter(({ late }) => late <= 5);
  let selected = 11;
</script>

## Basic

Import `ParallelCoordinates` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for twenty rows or more on three to seven measures, when the question is which rows fit on all of them. For two measures, use a [ScatterChart](/components/ScatterChart). For up to ten rows, a [DataTable](/components/DataTable) is easier to read.

Each row of `data` is one line. `dimensions` are the measures, as the names of properties. `label` names a row, and `series` sets its color.

<ParallelCoordinates data={carriers} dimensions={["price", "days", "late", "co2"]} label="carrier" series="kind" toolbar title="Carriers compared" />

The pointer takes the nearest line, and the tooltip has all of its values. The chart scrolls when the axes don't fit next to each other.

## Dimensions

A dimension can also be an object with a `key`, and a `label`, a `format` and a `domain` of its own. Without a `domain`, an axis goes from the lowest to the highest value, at round numbers. Turn a `domain` around to have the lowest value at the top.

<ParallelCoordinates data={carriers} {dimensions} label="carrier" series="kind" title="Carriers compared" subtitle="By kind" />

## Filter by ranges

Set `brushable` to filter the rows. Drag along an axis to set a range, drag an end of it to change it, and press the axis to clear it. The end that moves shows its value. Rows out of a range step back, and the table and the CSV file leave them out.

Bind `brushes` to read or set the ranges by the `key` of a dimension. The `brush` event has them too, with the rows in every range.

<ParallelCoordinates data={carriers} {dimensions} label="carrier" series="kind" brushable bind:brushes on:brush={({ detail }) => (kept = detail.data)} title="Carriers compared" subtitle="By kind" />

<div>{kept.length} carriers in range</div>

## Highlight

Set `highlight` to the series that matter, and the others are gray. Set `height` in pixels.

<ParallelCoordinates data={carriers} {dimensions} label="carrier" series="kind" highlight={["Rail"]} height={240} title="Rail against the others" />

## Select

Set `selectable` to select a row. `selected` is its index in `data`.

<ParallelCoordinates data={carriers} {dimensions} label="carrier" series="kind" selectable bind:selected title="Carriers compared" />

<div>Selected: {selected === null ? "none" : carriers[selected].carrier}</div>

## Loading and empty

<ParallelCoordinates loading title="Carriers compared" />

<ParallelCoordinates emptyText="No carriers yet" title="Carriers compared" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per row in range. The arrow keys go through the rows, and each is read with all of its values. Enter or Space selects.

With `brushable`, the two ends of each range are sliders of their own. The arrow keys move an end by about a hundredth of the axis, Page Up and Page Down by ten of those, and Home and End as far as the other end or the end of the axis. Escape clears the range. After each step the number of rows in range is read. `summary` changes the words. The data table lists the rows in range.
