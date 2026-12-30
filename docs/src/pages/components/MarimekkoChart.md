---
components: ["MarimekkoChart"]
description: Marimekko chart shows shares of columns that differ in size, with each column as wide as its size.
keywords: ["mekko", "mosaic plot", "market share", "composition"]
---

<script>
  import { MarimekkoChart } from "carbon-components-svelte/viz";

  const spend = Object.entries({
    Turin: { Material: 6240, Parts: 2640, Freight: 1320, Energy: 1800 },
    Ghent: { Material: 3830, Parts: 2490, Freight: 1160, Energy: 1420 },
    Porto: { Material: 3890, Parts: 1070, Freight: 600, Energy: 1140 },
    Lyon: { Material: 2150, Parts: 1590, Freight: 770, Energy: 990 },
    Gdańsk: { Material: 1970, Parts: 570, Freight: 370, Energy: 1190 },
  }).flatMap(([site, kinds]) =>
    Object.entries(kinds).map(([kind, k]) => ({ site, kind, cost: k * 1000 })),
  );
  const survey = [
    { shift: "Early", answer: "Yes", percent: 62, people: 140 },
    { shift: "Early", answer: "No", percent: 38 },
    { shift: "Late", answer: "Yes", percent: 48, people: 90 },
    { shift: "Late", answer: "No", percent: 52 },
    { shift: "Night", answer: "Yes", percent: 25, people: 35 },
    { shift: "Night", answer: "No", percent: 75 },
  ];
  /** @type {Intl.NumberFormatOptions} */
  const euros = { style: "currency", currency: "EUR", notation: "compact" };

  let selected = null;
</script>

## Basic

Import `MarimekkoChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when both the size of a column and its shares matter. When all columns are the same size, or their sizes don't matter, use a [StackedBar](/components/StackedBar) for each.

Pass one row per column and series, with the column in `x`, the value in `y` and the name of its part in `series`. A column is as wide as the sum of its values. Values of zero or less are left out.

<MarimekkoChart data={spend} x="site" y="cost" series="kind" title="What each site buys" />

A block has its share of the column, and the legend the names. A share that doesn't fit is left out. The tooltip and the table have all of them.

## Values

Set `format` to add the value to the tooltip and to what a screen reader hears.

<MarimekkoChart data={spend} x="site" y="cost" series="kind" format={euros} toolbar title="What each site buys" />

## Size of a column

When the values are shares already, pass the size of each column in `xValue`. Only one row of a column needs it.

<MarimekkoChart
  data={survey}
  x="shift"
  xValue="people"
  y="percent"
  series="answer"
  title="Would you change your shift?"
  subtitle="Width: people asked"
/>

## Order and height

Columns keep the order of the data. Set `sort` to `"value"` for the widest first. `height` is that of the columns, without their names.

<MarimekkoChart data={spend} x="site" y="cost" series="kind" sort="value" height={160} title="What each site buys" />

## Hide series

Press a name in the legend to hide its series, or press it with the Alt key to hide all others. Bind `hidden`, or listen for `legend:toggle`. The last series that shows can't be hidden.

<MarimekkoChart data={spend} x="site" y="cost" series="kind" hidden={["Material"]} title="What each site buys, without material" />

## Select

Set `selectable` and bind `selected`, which is the column and the series with a slash between.

<MarimekkoChart data={spend} x="site" y="cost" series="kind" selectable bind:selected title="What each site buys" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<MarimekkoChart x="site" y="cost" series="kind" loading height={160} title="What each site buys" />

<MarimekkoChart x="site" y="cost" series="kind" emptyText="Nothing bought yet" height={160} title="What each site buys" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per block, column by column. Enter or Space selects, and Escape leaves the block. Each is read with its share and its column, such as "Material: 52%, Turin". `summary` changes the words. The data table has a row per series and a column per column, with the share of each. In high contrast, the blocks keep their colors.
