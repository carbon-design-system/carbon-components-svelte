---
components: ["GraphCanvas"]
description: Graph canvas draws what depends on what, on a stage that moves and zooms for a graph larger than its place.
keywords: ["dependencies", "network", "dag", "flowchart", "topology", "lineage"]
---

<script>
  import { GraphCanvas } from "carbon-components-svelte/viz";

  /** @type {Array<[string, string[]]>} */
  const teams = [
    ["Customers", ["Web shop", "Dealer portal"]],
    ["Sales", ["Orders", "Prices"]],
    ["Finance", ["Credit check", "Invoices", "Ledger"]],
    ["Operations", ["Production plan", "Stock", "Line control", "Shipping"]],
  ];
  const systems = teams.flatMap(([team, names]) =>
    names.map((id) => ({ id, team })),
  );
  const calls = [
    { from: "Web shop", to: "Orders" },
    { from: "Web shop", to: "Prices" },
    { from: "Dealer portal", to: "Orders" },
    { from: "Dealer portal", to: "Prices" },
    { from: "Orders", to: "Credit check" },
    { from: "Orders", to: "Production plan" },
    { from: "Orders", to: "Stock" },
    { from: "Production plan", to: "Line control" },
    { from: "Production plan", to: "Stock" },
    { from: "Line control", to: "Shipping" },
    { from: "Stock", to: "Shipping" },
    { from: "Shipping", to: "Invoices" },
    { from: "Credit check", to: "Ledger" },
    { from: "Invoices", to: "Ledger" },
  ];

  /** @type {ReadonlyArray<string | number>} */
  let collapsed = ["Production plan"];
  let selected = "Production plan";
</script>

## Basic

Import `GraphCanvas` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to see what depends on what. For steps with a state, use [RunPlan](/components/RunPlan). When each node has one parent, use [TreeChart](/components/TreeChart).

Pass one row per node in `nodes` and one per link in `links`. Each node stands after all that lead to it, and a link that closes a circle runs back as a dashed line. The start of a node has the color of its `group`.

<GraphCanvas nodes={systems} links={calls} id="id" group="team" source="from" target="to" height={320} toolbar title="Systems behind an order" />

## View

The whole graph shows if its names can be read at that size. Otherwise it opens at its start, with a map in the corner. Drag or scroll to move it, and pinch, or scroll with Ctrl or Cmd, to zoom. Bind `transform` to read or set the view, and set it to `null` to go back.

Set `controls` to `false` to hide the buttons, or `minimap` to `false` to hide the map.

## Fold and select

Set `vertical` to go from top to bottom. Double-click a node to fold away what only that node leads to, and press the count to bring it back. Bind `collapsed` to the ids of the folded nodes. Set `selectable` to select a node.

<GraphCanvas nodes={systems} links={calls} id="id" group="team" source="from" target="to" vertical nodeWidth={136} selectable bind:selected bind:collapsed title="Systems behind an order" />

<div>Selected: {selected ?? "none"}</div>

## Lanes

Set `lane` to give each team or stage a band. `lanes` sets their order.

<GraphCanvas nodes={systems} links={calls} id="id" lane="team" source="from" target="to" height={520} title="Systems by team" />

## Own content

Use the `node` slot for more than a name, and `nodeWidth` and `nodeHeight` to make room for it. It can't have controls: the whole node takes the press.

<GraphCanvas nodes={systems} links={calls} id="id" source="from" target="to" nodeHeight={64} height={360} title="Systems and their teams">
  <div slot="node" let:node>
    <strong>{node.label}</strong>
    <div>{node.row.team}</div>
  </div>
</GraphCanvas>

## Loading and empty

<GraphCanvas id="id" source="from" target="to" height={160} loading title="Systems behind an order" />

<GraphCanvas id="id" source="from" target="to" height={160} emptyText="No systems yet" title="Systems behind an order" />

## Accessibility

The graph is one tab stop and works as a slider, with one step per node. Up and Down go through all nodes. Right goes to what a node leads to, and Left folds it or goes back. Enter or Space selects, `+` and `-` zoom, and `0` shows the whole graph. The view follows the node.

Each node is read with its links, such as "Orders, Sales, 5 links. From Web shop, Dealer portal. To Credit check, Production plan, Stock. Expanded". `summary` changes the words. The table view lists the links.

The graph runs from left to right in a right-to-left page too, as other charts do.
