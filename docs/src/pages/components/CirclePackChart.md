---
components: ["CirclePackChart"]
description: Circle pack chart shows many sizes at a glance, as circles inside a ring for each group.
keywords: ["bubble chart", "packed circles", "hierarchy"]
---

<script>
  import { CirclePackChart } from "carbon-components-svelte/viz";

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

  let selected = null;
</script>

## Basic

Import `CirclePackChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for a first look at how sizes and groups differ. Circles leave much of the place empty and are hard to compare, so use a [TreemapChart](/components/TreemapChart) to compare closely.

Pass one row per circle, with its name in `label`. Rows with the same name are summed, and those of zero or less are left out, of the table too. The area of a circle follows its value. Set `group` to put the circles of a group in one ring, in one color. The size of a ring is only the room its circles need.

<CirclePackChart data={spend} value="cost" label="item" group="group" format={euros} title="What we buy" />

A name is written whole, or cut after three letters or more, and the value goes below a whole name. The tooltip and the table have the text of every circle.

## Without groups

All circles have one color. Set `colors` to point some out.

<CirclePackChart data={spend} value="cost" label="item" format={euros} colors={{ Steel: "error" }} title="What we buy" />

## Diameter

`diameter` is `320` by default. In a narrower place, the chart gets smaller and leaves out the text that doesn't fit anymore.

<CirclePackChart data={spend} value="cost" label="item" group="group" format={euros} diameter={480} toolbar title="What we buy" />

## Hide groups

Press a name in the legend to hide its group, or press it with the Alt key to hide all others. Bind `hidden`, or listen for `legend:toggle`. The last group that shows can't be hidden.

<CirclePackChart data={spend} value="cost" label="item" group="group" format={euros} hidden={["Material"]} title="What we buy, without material" />

## Select

Set `selectable` and bind `selected`, which is the group and the name with a slash between, or the name alone without `group`.

<CirclePackChart data={spend} value="cost" label="item" group="group" format={euros} selectable bind:selected title="What we buy" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<CirclePackChart value="cost" label="item" loading diameter={200} title="What we buy" />

<CirclePackChart value="cost" label="item" emptyText="Nothing bought yet" diameter={200} title="What we buy" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per circle, from the largest group to the smallest. Enter or Space selects, and Escape leaves the circle. Each is read with its value, its share and its group, such as "Steel: €6.8M, 18%, Material". `summary` changes the words. The data table lists every circle.
