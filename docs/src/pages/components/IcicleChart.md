---
components: ["IcicleChart"]
description: Icicle chart shows a tree with a row for each level, and each part as wide as its share.
keywords: ["hierarchy", "partition", "composition", "tree"]
---

<script>
  import { IcicleChart } from "carbon-components-svelte/viz";

  const pump = [
    ["pump", null, "Pump P40"],
    ["drive", "pump", "Drive"],
    ["motor", "drive", "Motor"],
    ["winding", "motor", "Winding", 58],
    ["rotor", "motor", "Rotor", 46],
    ["shell", "motor", "Shell", 38],
    ["coupling", "drive", "Coupling", 23],
    ["control", "drive", "Control"],
    ["board", "control", "Board", 38],
    ["sensor", "control", "Sensor", 17],
    ["cable", "control", "Cable", 6],
    ["housing", "pump", "Housing"],
    ["casting", "housing", "Casting", 74],
    ["flange", "housing", "Flange", 31],
    ["paint", "housing", "Paint", 5],
    ["wheel", "pump", "Wheel"],
    ["impeller", "wheel", "Impeller", 48],
    ["bearings", "wheel", "Bearings", 26],
    ["seals", "wheel", "Seals", 14],
    ["assembly", "pump", "Assembly"],
    ["labor", "assembly", "Labor", 52],
    ["test", "assembly", "Test", 18],
  ].map(([id, parent, name, cost]) => ({ id, parent, name, cost }));
  /** @type {Intl.NumberFormatOptions} */
  const euros = { style: "currency", currency: "EUR", maximumFractionDigits: 0 };

  let root = "drive";
  let selected = null;
</script>

## Basic

Import `IcicleChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when all levels matter at once. To go through them one at a time, use a [BreakdownTree](/components/BreakdownTree).

Pass one row per part, with its `id` and that of its `parent`. A part without a value is worth what is below it. One that is worth more than that leaves the rest empty. A part of zero or less is left out, of the table too.

<IcicleChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} title="Cost by part" />

The whole is gray, and each branch below it has a color. A name is written whole, or cut after three letters or more. A value is written whole or not at all, and goes before the name does. The tooltip and the table have the text of every part.

## Inside a part

Set `root` to the part to start from. What is above it stays at full width, as steps back up. Set it from `select` to go in and out with a press.

<IcicleChart
  data={pump}
  id="id"
  parent="parent"
  value="cost"
  label="name"
  format={euros}
  title="Cost by part"
  selectable
  bind:root
  on:select={({ detail }) => {
    root = detail.id;
  }}
/>

## Legend

The legend shows when a branch has no room for its name, or is hidden. Set `legend` to `true` or `false` to decide yourself. Press a name to hide its branch, or press it with the Alt key to hide all others.

<IcicleChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} hidden={["drive"]} title="Cost by part, without the drive" />

## Levels and order

`maxDepth` is how many levels to draw below the top, and `rowHeight` the height of each. Parts keep the order of the data. Set `sort` to `"value"` for the largest first.

<IcicleChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} maxDepth={2} rowHeight={40} sort="value" title="Cost by part" />

## Shares

Set `valueType` to `"percent"` for the share of the top, or `"none"` for the names alone.

<IcicleChart data={pump} id="id" parent="parent" value="cost" label="name" valueType="percent" toolbar title="Share of the cost" />

## Color by group

Set `group` to color by something else than the branch, and `colors` to fix a color per group.

<IcicleChart
  data={pump}
  id="id"
  parent="parent"
  value="cost"
  label="name"
  format={euros}
  group={({ id }) => (["coupling", "bearings", "seals"].includes(String(id)) ? "Bought" : "Made here")}
  colors={{ Bought: "warning", "Made here": "neutral" }}
  title="Made or bought"
/>

## Select

<IcicleChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} selectable bind:selected title="Cost by part" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

While there is no data, the chart keeps room for `placeholderRows` levels.

<IcicleChart id="id" parent="parent" value="cost" loading title="Cost by part" />

<IcicleChart id="id" parent="parent" value="cost" emptyText="No parts yet" title="Cost by part" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per part, each before what is below it. Enter or Space selects, and Escape leaves the part. Each is read with its value, its share and the names above it, such as "Motor: €142, 29%, Drive". `summary` changes the words. The data table lists every part with its level. In high contrast, the blocks keep their colors.
