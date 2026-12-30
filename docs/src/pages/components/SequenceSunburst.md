---
components: ["SequenceSunburst"]
description: Sequence sunburst shows the ways that people take, with a ring for each step.
keywords: ["path", "journey", "flow", "clickstream", "radial"]
---

<script>
  import { SequenceSunburst } from "carbon-components-svelte/viz";

  const visits = [
    { way: "Home/Search/Part/Cart/Order", count: 1840 },
    { way: "Home/Search/Part/Cart", count: 520 },
    { way: "Home/Search/Part", count: 2600 },
    { way: "Home/Search", count: 900 },
    { way: "Home/Part/Cart/Order", count: 760 },
    { way: "Home/Part", count: 1300 },
    { way: "Home/Orders/Invoice", count: 1140 },
    { way: "Home/Orders", count: 680 },
    { way: "Home", count: 1200 },
    { way: "Search/Part/Cart/Order", count: 520 },
    { way: "Search/Part", count: 900 },
    { way: "Orders/Invoice", count: 700 },
    { way: "Orders", count: 400 },
  ];
  let selected = null;
</script>

## Basic

Import `SequenceSunburst` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when people take many ways through the same steps. For one known way, use a [FunnelChart](/components/FunnelChart), which shows how many are left at each step.

Pass one row per way, with its `steps` in order, as an array or as a text split by `separator`. `value` is how many took it. Without it, each row counts as one.

<SequenceSunburst data={visits} steps="way" value="count" title="Ways through the shop" />

The first ring is where people start, and each ring further out is the next step. An arc is as wide as the share of people who came that way. Where nothing is further out, they stopped. A step has the same color in every ring, and the list says how many came to it.

Point at an arc to light the way to it, which the tooltip names. Press a step in the list to leave out all ways with it, or press it with the Alt key to hide all others.

## The way above the chart

Set `trail` to show the way above the chart too, for a screen that many look at. With nothing under the pointer, it shows the way to the `selected` step. `trailLabel` changes what it says after the way.

<SequenceSunburst data={visits} steps="way" value="count" trail title="Ways through the shop" />

## Size and colors

`diameter` is the widest the rings get, and `maxDepth` is how many steps to draw. Set `colors` to fix a color per step, and `rootLabel` to name the center. With `legendPosition` set to `"bottom"`, the names are below the rings, without numbers.

<SequenceSunburst data={visits} steps="way" value="count" rootLabel="Visits" diameter={240} maxDepth={3} colors={{ Cart: "success" }} legendPosition="bottom" title="The first three steps" />

## Select

`selected` is the way to a step, joined by `separator`. The `select` event has the `path` as an array, how many `stopped` there, and the `rows` that came that way.

<SequenceSunburst data={visits} steps="way" value="count" selectable bind:selected title="Ways through the shop" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<SequenceSunburst steps="way" value="count" loading diameter={200} title="Ways through the shop" />

<SequenceSunburst steps="way" value="count" emptyText="No visits yet" diameter={200} title="Ways through the shop" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per arc, each before what is further out. Enter or Space selects, and Escape leaves the step. Each is read with its number, its share and the steps before it, such as "Cart: 2.4K, 18%, Home, Search, Part". `summary` changes the words. The data table lists every way. In high contrast, the rings keep their colors.
