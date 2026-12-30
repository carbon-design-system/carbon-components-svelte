---
components: ["HivePlot"]
description: Hive plot puts each kind of thing on an axis of its own and draws what is linked between them.
keywords: ["network", "graph", "topology", "links", "dependencies"]
---

<script>
  import { HivePlot } from "carbon-components-svelte/viz";

  /** @type {Record<string, string[]>} */
  const suppliers = {
    "Halden Castings": ["Housing", "Impeller"],
    "Tessin Seals": ["Seal ring"],
    "Marlow Motors": ["Motor", "Drive"],
    "Adria Cable": ["Cable"],
    "Brevik Steel": ["Shaft", "Bolts"],
  };
  /** @type {Record<string, string[]>} */
  const pumps = {
    P20: ["Housing", "Impeller", "Shaft", "Seal ring", "Motor", "Bolts"],
    P40: ["Housing", "Impeller", "Shaft", "Seal ring", "Motor", "Drive", "Cable", "Bolts"],
    P60: ["Housing", "Impeller", "Shaft", "Seal ring", "Motor", "Drive"],
    Booster: ["Drive", "Cable", "Motor", "Seal ring"],
  };
  const items = [
    ...Object.keys(suppliers).map((name) => ({ name, kind: "Suppliers" })),
    ...pumps.P40.map((name) => ({ name, kind: "Parts" })),
    ...Object.keys(pumps).map((name) => ({ name, kind: "Pumps" })),
  ];
  const ties = [
    ...Object.entries(suppliers).flatMap(([from, parts]) =>
      parts.map((to) => ({ from, to })),
    ),
    ...Object.entries(pumps).flatMap(([to, parts]) =>
      parts.map((from) => ({ from, to })),
    ),
  ];

  /** @type {Record<string, number>} */
  const years = { P20: 2014, P40: 2019, P60: 2023, Booster: 2025 };
  const dated = items.map((item) => ({ ...item, since: years[item.name] }));

  let selected = "Motor";
</script>

## Basic

Import `HivePlot` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to see how two or three kinds of things are tied together. To look one up, use [DataTable](/components/DataTable).

Pass one row per node in `nodes` and one per link in `links`. Each `group` has an axis, clockwise from the top in the order of the data, or in the order you pass to `order`. The more links a node has, the further out it stands.

<HivePlot nodes={items} links={ties} id="name" group="kind" source="from" target="to" toolbar title="What is tied together" />

## Position

Set `position` to a number of the node to place it by that number, the largest the furthest out. An axis with a node that has no number keeps the order by links.

<HivePlot nodes={dated} links={ties} id="name" group="kind" source="from" target="to" position="since" title="Pumps by the year they came out" />

## Select

Set `selectable` to select a node. The `select` event has its `links`, each with its `rows`.

<HivePlot nodes={items} links={ties} id="name" group="kind" source="from" target="to" selectable bind:selected title="What is tied together" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<HivePlot id="name" group="kind" source="from" target="to" loading title="What is tied together" />

<HivePlot id="name" group="kind" source="from" target="to" emptyText="Nothing to show yet" title="What is tied together" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per node. The arrow keys go along each axis from the center out, and each node is read with its axis and what it is linked to, such as "Seal ring, Parts, 5 links. Linked to Tessin Seals, P20, P40, P60, Booster". Enter or Space selects. `summary` changes the words.

In a narrow place the axes get shorter, the counts go, and a name breaks in two lines before it is cut. In high contrast, the links have the color of the text and the dots an outline.
