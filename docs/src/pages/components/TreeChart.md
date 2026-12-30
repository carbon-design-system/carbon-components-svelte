---
components: ["TreeChart"]
description: Tree chart shows what belongs to what, with a column of names per level and lines between them.
keywords: ["hierarchy", "dendrogram", "branches", "parts", "taxonomy"]
---

<script>
  import { TreeChart } from "carbon-components-svelte/viz";

  const pump = [
    ["pump", null, "Pump P40"],
    ["drive", "pump", "Drive"],
    ["motor", "drive", "Motor"],
    ["winding", "motor", "Winding"],
    ["rotor", "motor", "Rotor"],
    ["shell", "motor", "Shell"],
    ["coupling", "drive", "Coupling"],
    ["control", "drive", "Control"],
    ["board", "control", "Board"],
    ["sensor", "control", "Sensor"],
    ["cable", "control", "Cable"],
    ["housing", "pump", "Housing"],
    ["casting", "housing", "Casting"],
    ["flange", "housing", "Flange"],
    ["paint", "housing", "Paint"],
    ["wheel", "pump", "Wheel"],
    ["impeller", "wheel", "Impeller"],
    ["bearings", "wheel", "Bearings"],
    ["seals", "wheel", "Seals"],
  ].map(([id, parent, name]) => ({ id, parent, name }));

  /** @type {ReadonlyArray<string | number>} */
  let collapsed = ["motor", "wheel"];
  let selected = null;
</script>

## Basic

Import `TreeChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to show what belongs to what. To work with the items, such as to open or to check them, use a [TreeView](/components/TreeView). When the parts have a size, use an [IcicleChart](/components/IcicleChart).

Pass one row per name, with its `id` and that of its `parent`. A row without a parent in the data is at the top, and there can be several.

<TreeChart data={pump} id="id" parent="parent" label="name" title="What a pump is made of" />

The levels spread out over the width. A tree that needs more room scrolls. A very long name is cut, and is whole in the tooltip and in the table.

## Folded

Press a name to fold away what is below it. A full dot and a count then say how much that is. Bind `collapsed` to the ids of those names, or listen to `toggle`.

<TreeChart data={pump} id="id" parent="parent" label="name" bind:collapsed title="What a pump is made of" />

## Last column

Set `type` to `"dendrogram"` to stand all names that have nothing below them in the last column. Each name has 28 pixels, or its share of `height`.

<TreeChart data={pump} id="id" parent="parent" label="name" type="dendrogram" height={260} toolbar title="What a pump is made of" />

## Select

With `selectable`, press a name to select it, and its dot to fold what is below it.

<TreeChart data={pump} id="id" parent="parent" label="name" selectable bind:selected title="What a pump is made of" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<TreeChart id="id" parent="parent" loading height={140} title="What a pump is made of" />

<TreeChart id="id" parent="parent" emptyText="No parts yet" height={140} title="What a pump is made of" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per name. Up and Down go to the name before and after. Right unfolds a name, or goes to the first one below it. Left folds it, or goes to the one above it. Enter or Space selects, or folds when nothing can be selected. Each is read with its level, such as "Motor, level 3, collapsed". `summary` changes the words. The data table lists every name with the one it is part of, folded away or not.
