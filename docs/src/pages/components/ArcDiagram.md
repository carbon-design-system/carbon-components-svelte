---
components: ["ArcDiagram"]
description: Arc diagram puts names on one line with an arc for each link, and those that run back stand below it.
keywords: ["network", "links", "process", "rework", "connections"]
---

<script>
  import { ArcDiagram } from "carbon-components-svelte/viz";

  /** @type {Array<[string, string[]]>} */
  const areas = [
    ["Parts", ["Cutting", "Milling", "Painting"]],
    ["Assembly", ["Sealing", "Motor", "Wiring"]],
    ["Tests", ["Leak test", "Test run"]],
  ];
  const stations = areas.flatMap(([area, names]) =>
    names.map((id) => ({ id, area })),
  );
  const moves = [
    { from: "Cutting", to: "Milling", pumps: 640 },
    { from: "Milling", to: "Painting", pumps: 460 },
    { from: "Milling", to: "Sealing", pumps: 174 },
    { from: "Painting", to: "Sealing", pumps: 452 },
    { from: "Sealing", to: "Motor", pumps: 630 },
    { from: "Motor", to: "Wiring", pumps: 630 },
    { from: "Wiring", to: "Leak test", pumps: 628 },
    { from: "Leak test", to: "Test run", pumps: 571 },
    { from: "Leak test", to: "Sealing", pumps: 57 },
    { from: "Test run", to: "Motor", pumps: 12 },
    { from: "Test run", to: "Wiring", pumps: 7 },
  ];

  let selected = "Sealing";
</script>

## Basic

Import `ArcDiagram` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to see what goes back to an earlier step. When nothing goes back, use [RunPlan](/components/RunPlan).

Pass one row per node in `nodes` and one per link in `links`. Rows with the same `source` and `target` are one link, and their values are summed. Set `directed` when a link has a direction: those that run back stand below the names. A link has the color of the `group` it starts in.

<ArcDiagram nodes={stations} links={moves} id="id" group="area" source="from" target="to" value="pumps" directed toolbar title="Pumps that go back" subtitle="Pumps in week 50" />

## Order

Nodes stand in the order of the data. Set `sort` to `"group"` to put those of a group side by side, or to `"degree"` to put those with the most links first.

<ArcDiagram nodes={stations} links={moves} id="id" group="area" source="from" target="to" value="pumps" sort="degree" title="Stations with the most links" subtitle="Pumps in week 50" />

## Select

Set `selectable` to select a node. The `select` event has its `links`, each with its `rows`.

<ArcDiagram nodes={stations} links={moves} id="id" group="area" source="from" target="to" value="pumps" directed selectable bind:selected title="Pumps in week 50" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<ArcDiagram id="id" source="from" target="to" loading title="Pumps in week 50" />

<ArcDiagram id="id" source="from" target="to" emptyText="No pumps yet" title="Pumps in week 50" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per node. The arrow keys go along the line, and each node is read with its links, such as "Test run, Tests, 3 links. From Leak test 571. To Motor 12, Wiring 7". Enter or Space selects. The description names the largest link. `summary` changes the words.

In a narrow place the line runs from top to bottom, and a long name breaks in two lines before it is cut. In high contrast, the links have the color of the text and the dots an outline.
