---
components: ["SunburstChart"]
description: Sunburst chart shows a tree as rings around a center, with each part as wide as its share.
keywords: ["hierarchy", "partition", "composition", "tree", "radial"]
---

<script>
  import { SunburstChart } from "carbon-components-svelte/viz";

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

  /** @type {string | number | null} */
  let root = "drive";
  let selected = null;
</script>

## Basic

Import `SunburstChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to show how deep a tree goes. When the names of the parts matter, use an [IcicleChart](/components/IcicleChart), which has room for them.

Pass one row per part, with its `id` and that of its `parent`. A part without a value is worth what is below it. One that is worth more than that leaves the rest empty. A part of zero or less is left out, of the table too.

<SunburstChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} title="Cost by part" />

The center has the name and the value of the whole. The name goes when the hole is too small for it, and then the value. The first ring has a color per branch, and each ring further out is lighter. The tooltip and the table have the name of every part.

Point at a part to light the way to it, or at a row of the list to light its branch. Press a row to hide its branch, or press it with the Alt key to hide all others.

## Inside a part

Set `root` to the part in the center, which is then a button to the part above it. Set it from `select` to go into a part with a press. A part with nothing below it has one light ring around it.

<SunburstChart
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
    if (!detail.leaf) root = detail.id;
  }}
/>

## Size

`diameter` is the widest the rings get, and `innerRadius` is the hole as a share of the radius. `maxDepth` is how many rings to draw. Parts keep the order of the data. Set `sort` to `"value"` for the largest first.

<SunburstChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} diameter={200} innerRadius={0.5} maxDepth={2} sort="value" title="Cost by part" />

## Legend

In a narrow place, the list goes below the rings. Set `legendPosition` to `"bottom"` for the names alone, always below, or `legend` to `false` for none.

<SunburstChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} legendPosition="bottom" toolbar title="Cost by part" />

## Color by group

Set `group` to color by something else than the branch, and `colors` to fix a color per group. Every ring then has its full color. A part inside of one of the same group is counted once in the list.

<SunburstChart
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

## Center

Use the default slot to show something else in the hole.

<SunburstChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} title="Cost by part" let:formattedTotal>
  <strong>{formattedTotal}</strong>
  a piece
</SunburstChart>

## Select

<SunburstChart data={pump} id="id" parent="parent" value="cost" label="name" format={euros} selectable bind:selected title="Cost by part" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<SunburstChart id="id" parent="parent" value="cost" loading diameter={200} title="Cost by part" />

<SunburstChart id="id" parent="parent" value="cost" emptyText="No parts yet" diameter={200} title="Cost by part" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per part, each before what is further out. Enter or Space selects, and Escape leaves the part. Each is read with its value, its share and the names above it, such as "Motor: €142, 29%, Drive". `summary` changes the words, and `upLabel` names the button in the center. The data table lists every part with its ring. In high contrast, the rings keep their colors.
