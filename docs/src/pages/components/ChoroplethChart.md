---
components: ["ChoroplethChart"]
description: Choropleth chart colors the regions of a map by their values, to show where something is high or low.
keywords: ["map", "geography", "GeoJSON", "regions", "countries", "bubble map", "points"]
---

<script>
  import { ChoroplethChart } from "carbon-components-svelte/viz";

  // A country that doesn't exist, in longitude and latitude.
  const SHAPES = {
    Northreach: [[[2, 50], [8, 52], [14, 52], [22, 49], [20, 44], [10, 43], [3, 45]]],
    Westmarch: [[[3, 45], [10, 43], [11, 37], [6, 33], [1, 36], [0, 41]]],
    Midlands: [[[10, 43], [20, 44], [23, 39], [18, 35], [11, 37]]],
    Eastvale: [[[20, 44], [22, 49], [31, 47], [33, 40], [23, 39]]],
    Southshore: [[[6, 33], [11, 37], [18, 35], [20, 30], [12, 27], [7, 29]]],
    Lakeland: [
      [[18, 35], [23, 39], [33, 40], [32, 33], [26, 29], [20, 30]],
      // The lake.
      [[24, 36], [28, 36], [28, 33], [24, 33]],
    ],
    Isles: [[[35, 35], [38, 36], [39, 33], [36, 32]]],
  };
  const features = Object.entries(SHAPES).map(([name, coordinates]) => ({
    type: "Feature",
    id: name,
    properties: { name },
    geometry: { type: "Polygon", coordinates },
  }));

  const late = [
    { region: "Northreach", share: 0.018 },
    { region: "Westmarch", share: 0.031 },
    { region: "Midlands", share: 0.042 },
    { region: "Eastvale", share: 0.062 },
    { region: "Southshore", share: 0.024 },
    { region: "Lakeland", share: 0.094 },
  ];
  const change = [
    { region: "Northreach", orders: -40 },
    { region: "Westmarch", orders: 0 },
    { region: "Midlands", orders: 20 },
    { region: "Eastvale", orders: 70 },
    { region: "Southshore", orders: -80 },
    { region: "Lakeland", orders: 50 },
    { region: "Isles", orders: 10 },
  ];
  const depots = [
    { label: "Harbor", at: [4, 48], value: 1900 },
    { label: "Old town", at: [15, 40], value: 2600 },
    { label: "Lakeside", at: [30, 37], value: 620 },
    { label: "Mill", at: [12, 31], value: 140 },
  ];
  /** @type {Intl.NumberFormatOptions} */
  const percent = { style: "percent", minimumFractionDigits: 1 };

  let selected = "Midlands";
</script>

## Basic

Import `ChoroplethChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when it matters where the regions are. When a place is only a name, use [RankBars](/components/RankBars), which are easier to compare. When small regions matter as much as large ones, use a [TileGridMap](/components/TileGridMap).

A large region stands out whatever its value, so show rates, such as a share or an amount per person, and not totals.

<ChoroplethChart {features} data={late} region="region" value="share" format={percent} title="Late deliveries" subtitle="Share of all" />

The library has no maps of its own. Pass one as `features`: GeoJSON features or a `FeatureCollection`, with polygons in longitude and latitude. [Natural Earth](https://www.naturalearthdata.com) has maps of the world that are free to use. A shape that crosses 180° has to be cut there, as it is in those files. One that isn't is drawn across the whole map.

The `region` of a row is matched against the id of a feature. Rows of the same region are summed, and features with the same id are one region. A sum of rates is not a rate, so for a share or an amount per person pass one row per region. A region without a value is hatched, and the legend then names it.

## Match and name

By default the id of a feature is its `id`, then its `properties.id`, then its `properties.name`, and its name is `properties.name`. For a map with other names, such as `properties.iso_a2`, set `featureId` and `featureLabel` to functions that read them.

## Colors

Set `palette` to `"blue"`, `"purple"`, `"cyan"` or `"teal"`, or to `"red-cyan"` or `"purple-teal"` for values on both sides of zero. The colors go from the lowest region to the highest. Set `domain` to give several maps the same scale.

<ChoroplethChart {features} data={change} region="region" value="orders" palette="red-cyan" height={280} title="Change in orders" />

## Points

Set `points` to show places over the regions, such as offices or depots. Each has a `label`, its longitude and latitude as `at`, and a `value`, which the area of its circle follows. `pointsLabel` says what the values are.

<ChoroplethChart {features} data={late} region="region" value="share" format={percent} points={depots} pointsLabel="Parcels a day" toolbar title="Late deliveries and depots" />

Leave out `region` and `value` for a map with points only. Totals are fine here, as a circle doesn't grow with its region. A point without a `value` has the smallest circle, and one outside the map is only in the data table.

<ChoroplethChart {features} points={depots} pointsLabel="Parcels a day" height={280} title="Depots" />

## Height and projection

`height` is the most a map takes. One that is as wide as its place is lower. The default `projection`, `"mercator"`, keeps the shapes of regions but draws them larger the farther they are from the equator. Set it to `"equal-earth"` for a map of the world: a region then has as much color as it has land. `"equirectangular"` draws degrees as they are, also those of shapes that are projected already.

<ChoroplethChart {features} data={late} region="region" value="share" format={percent} projection="equal-earth" height={200} title="Late deliveries" />

## Select

A click or Enter selects a region, whose id is `selected`, or a point, whose id is `selectedPoint`. Selecting one clears the other.

<ChoroplethChart {features} data={late} region="region" value="share" format={percent} height={280} selectable bind:selected toolbar title="Late deliveries" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<ChoroplethChart region="region" value="share" loading height={140} title="Late deliveries" />

<ChoroplethChart region="region" value="share" emptyText="No deliveries yet" height={140} title="Late deliveries" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per region and point. The arrow keys go through the regions by name, as a map has no order of its own, and then through the points. Each is read with its value, such as "Eastvale: 6.2%". Enter or Space selects. `summary` changes the words, and `noValueText` those for a region without a value. The data table lists every region and point by name.
