---
components: ["TreemapChart"]
description: Treemap chart shows what a total is made of, with a block for each part, as large as its value.
keywords: ["treemap", "composition", "parts of a whole", "spend"]
---

<script>
  import { TreemapChart } from "carbon-components-svelte/viz";

  const spend = Object.entries({
    Material: { Steel: 6840, Aluminum: 5210, Castings: 3420, Seals: 1180, Cables: 960, Paint: 540 },
    Parts: { Motors: 4130, Bearings: 1740, Sensors: 1290, Valves: 880, Screws: 310 },
    Freight: { Road: 2460, Sea: 1120, Air: 640 },
    Energy: { Power: 2980, Gas: 1370 },
    Services: { Repairs: 1060, Cleaning: 420, Testing: 390, Security: 280 },
  }).flatMap(([group, items]) =>
    Object.entries(items).map(([item, k]) => ({ group, item, cost: k * 1000 })),
  );
  /** @type {Intl.NumberFormatOptions} */
  const euros = { style: "currency", currency: "EUR", notation: "compact" };

  let root = null;
  let selected = null;
</script>

## Basic

Import `TreemapChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Areas are harder to compare than lengths. For up to about ten parts, use [RankBars](/components/RankBars). Use a treemap for more of them, or when their groups matter as much as they do.

Pass one row per part, with its name in `label`. Rows with the same name are summed, and those of zero or less are left out, of the table too. Set `group` to keep the parts of a group together, in one color.

<TreemapChart data={spend} value="cost" label="item" group="group" format={euros} title="What we buy" subtitle="2026" />

A name is written whole, or cut after three letters or more. A value is written whole or not at all, and goes before the name does. The tooltip and the table have the text of every block.

## Without groups

All blocks have one color, as their size says all there is. Set `colors` to point some out.

<TreemapChart data={spend} value="cost" label="item" format={euros} colors={{ Steel: "error" }} title="What we buy" />

## Highlight

Set `highlight` to the groups or the blocks to talk about. They keep their color and the rest turn gray. A block goes by its label, or by `"group/label"` when two groups have the same one.

<TreemapChart data={spend} value="cost" label="item" group="group" format={euros} highlight={["Energy", "Steel"]} title="Steel costs more than all energy" />

## Inside a group

Set `root` to a group to show it alone, in its own color. Set it from `select` to go in with a press, and name the way back in `upLabel`.

<TreemapChart
  data={spend}
  value="cost"
  label="item"
  group="group"
  format={euros}
  title="What we buy"
  upLabel="What we buy"
  selectable
  bind:root
  on:select={({ detail }) => {
    root = root ?? detail.group;
  }}
/>

## Shares

Set `valueType` to `"percent"` for the share of the whole, or `"none"` for the names alone.

<TreemapChart data={spend} value="cost" label="item" group="group" valueType="percent" title="Share of what we buy" />

## Hide groups

Press a name in the legend to hide its group, or press it with the Alt key to hide all others. Bind `hidden`, or listen for `legend:toggle`. The last group that shows can't be hidden.

<TreemapChart data={spend} value="cost" label="item" group="group" format={euros} hidden={["Material"]} title="What we buy, without material" />

## Select

Set `selectable` and bind `selected`, which is the group and the name with a slash between, or the name alone without `group`.

<TreemapChart data={spend} value="cost" label="item" group="group" format={euros} selectable bind:selected title="What we buy" />

<div>Selected: {selected ?? "none"}</div>

## Shape

The chart is as wide as its place. `aspectRatio` is the width over the height, `2` by default.

<TreemapChart data={spend} value="cost" label="item" group="group" format={euros} aspectRatio={4} toolbar title="What we buy" />

## Loading and empty

<TreemapChart value="cost" label="item" loading aspectRatio={4} title="What we buy" />

<TreemapChart value="cost" label="item" emptyText="Nothing bought yet" aspectRatio={4} title="What we buy" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per block, from the largest group to the smallest. Enter or Space selects, and Escape leaves the block. Each is read with its value, its share and its group, such as "Steel: €6.8M, 18%, Material". `summary` changes the words. The data table lists every block. In high contrast, the blocks keep their colors.
