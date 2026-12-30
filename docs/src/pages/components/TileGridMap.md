---
components: ["TileGridMap"]
description: Tile grid map shows a value per region in squares of the same size, which stand about where the regions are.
keywords: ["map", "geography", "states", "countries", "cartogram"]
---

<script>
  import { TileGridMap } from "carbon-components-svelte/viz";

  const late = Object.entries({
    PT: 0.018, ES: 0.029, FR: 0.034, IT: 0.021, DE: 0.031, BE: 0.024,
    NL: 0.027, LU: 0.026, CH: 0.062, AT: 0.038, PL: 0.044, CZ: 0.041,
    SK: 0.052, SI: 0.033, DK: 0.056, GB: 0.094, IE: 0.081, HU: 0.059,
  }).map(([country, share]) => ({ country, share }));
  const orders = Object.entries({
    CA: 9200, TX: 6400, NY: 5800, FL: 4100, IL: 2900, WA: 2700, PA: 2500,
    MA: 2300, GA: 2100, CO: 1900, NC: 1700, VA: 1600, AZ: 1500, OH: 1400,
    MI: 1300, NJ: 1250, MN: 1100, OR: 1050, TN: 900, MD: 850, WI: 800,
  }).map(([state, count]) => ({ state, count }));
  /** @type {Intl.NumberFormatOptions} */
  const percent = { style: "percent", minimumFractionDigits: 1 };

  const halls = [
    { id: "A1", label: "Hall A1", row: 0, column: 0 },
    { id: "A2", label: "Hall A2", row: 0, column: 1 },
    { id: "B1", label: "Hall B1", row: 1, column: 0 },
    { id: "B2", label: "Hall B2", row: 1, column: 1 },
    { id: "Dock", label: "Loading dock", row: 1, column: 2 },
  ];
  const load = [
    { hall: "A1", pallets: 240 },
    { hall: "A2", pallets: 130 },
    { hall: "B1", pallets: 95 },
    { hall: "Dock", pallets: 40 },
  ];

  let selected = "CH";
</script>

## Basic

Import `TileGridMap` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when every region counts the same, however large it is. When the shape and the size of the regions matter, use a [ChoroplethChart](/components/ChoroplethChart). When a place is only a name, use [RankBars](/components/RankBars).

By default the tiles are the United States. The `region` of a row is matched against the code on a tile. Rows of the same region are summed. A sum of rates is not a rate, so for a share or an amount per person pass one row per region. A region without a value is hatched, and the legend then names it.

<TileGridMap data={orders} region="state" value="count" title="Orders by state" />

A tile is up to 72 pixels wide. From 52 pixels on, it has its value below its code. The tooltip always has both, with the name of the region.

## Europe

Set `layout` to `"europe"` for the countries of Europe, by their two-letter codes.

<TileGridMap layout="europe" data={late} region="country" value="share" format={percent} toolbar title="Late deliveries" subtitle="Share of all" />

## Your own tiles

Pass `layout` an array of tiles. Each has an `id`, which it shows, a `label`, and a `row` and a `column` that start at 0.

<TileGridMap layout={halls} data={load} region="hall" value="pallets" palette="teal" title="Pallets by hall" />

## Colors

Set `palette` to `"blue"`, `"purple"`, `"cyan"` or `"teal"`, or to `"red-cyan"` or `"purple-teal"` for values on both sides of zero. The colors go from the lowest region to the highest. Set `domain` to give several maps the same scale.

<TileGridMap data={orders} region="state" value="count" palette="purple" domain={[0, 10000]} title="Orders by state" />

## Select

<TileGridMap layout="europe" data={late} region="country" value="share" format={percent} selectable bind:selected title="Late deliveries" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<TileGridMap layout={halls} region="hall" value="pallets" loading title="Pallets by hall" />

<TileGridMap layout={halls} region="hall" value="pallets" emptyText="No pallets yet" title="Pallets by hall" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per tile. Left and Right go through the tiles row by row, and Up and Down stay in the column. Each is read with its value, such as "France: 3.4%". Enter or Space selects. `summary` changes the words, and `noValueText` those for a region without a value. The data table lists every region by name.
