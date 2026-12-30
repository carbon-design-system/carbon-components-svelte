---
components: ["NodeEditor"]
description: Node editor lets people build a graph by hand, such as the steps of a rule or a workflow, with links between the nodes and undo for each edit.
keywords: ["workflow", "flowchart", "graph", "diagram", "builder", "automation"]
---

<script>
  import { Button } from "carbon-components-svelte";
  import { NodeEditor } from "carbon-components-svelte/viz";

  let nodes = [
    { id: "ask", name: "Request over €50,000", kind: "Start", x: 0, y: 96 },
    { id: "budget", name: "In the budget?", kind: "Decision", x: 224, y: 96 },
    { id: "lead", name: "Site lead approves", kind: "Person", x: 448, y: 0 },
    { id: "cfo", name: "Finance approves", kind: "Person", x: 448, y: 192 },
    { id: "bids", name: "Ask for three bids", kind: "Task", x: 672, y: 96 },
  ];
  /** @type {Array<{ from: string; to: string; when?: string }>} */
  let links = [
    { from: "ask", to: "budget" },
    { from: "budget", to: "lead", when: "Yes" },
    { from: "budget", to: "cfo", when: "No" },
    { from: "lead", to: "bids" },
    { from: "cfo", to: "bids" },
  ];
  /** @type {{ nodes: ReadonlyArray<string>; links: ReadonlyArray<string> }} */
  let selected = { nodes: ["cfo"], links: [] };

  /** @type {NodeEditor} */
  let editor;
  let added = 0;

  const checks = [
    { id: "in", name: "Goods come in", x: 0, y: 56 },
    { id: "check", name: "Check", x: 240, y: 56 },
    { id: "stock", name: "Stock", x: 480, y: 0 },
    { id: "back", name: "Send back", x: 480, y: 112 },
  ];
  const paths = [
    { from: "in", to: "check" },
    { from: "check", to: "stock", port: "good" },
    { from: "check", to: "back", port: "bad" },
  ];
</script>

## Basic

Import `NodeEditor` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when people decide what leads to what. For one rule with a yes or a no, use [ConditionBuilder](/components/ConditionBuilder). To show a graph that nobody edits, use [GraphCanvas](/components/GraphCanvas).

Bind `nodes` and `links`. The editor writes new rows and never changes yours in place. `x` and `y` of a node are its place in pixels, and nodes without one are arranged by their links. `linkLabel` names a link, such as the answer that takes it.

Drag a node to move it, and drag from the dot at its end to another node to link them. Press a node or a link to select it, with Shift for more, or drag with Shift to select an area.

<NodeEditor bind:nodes bind:links bind:selected id="id" label="name" source="from" target="to" linkLabel="when" height={320} title="Purchases over €50,000" />

<div>Selected: {[...selected.nodes, ...selected.links].join(", ") || "none"}</div>

## Edits

`change` fires after each edit with its `type` and the new rows, such as to save them. A whole drag is one edit. Call `preventDefault()` on `connect` to refuse a link, or on `remove` to keep what would be removed.

Call `add` to add rows as an edit that undo takes back. A node without a place gets a free one in the middle of the view. Rows that change from outside, such as a name in a side panel, stay as they are when an edit is undone.

<NodeEditor bind:this={editor} bind:nodes bind:links id="id" label="name" source="from" target="to" linkLabel="when" height={320} title="Purchases over €50,000">
  <Button
    slot="actions"
    kind="ghost"
    size="small"
    on:click={() => {
      added += 1;
      editor.add({ nodes: [{ id: `task-${added}`, name: "New task", kind: "Task" }] });
    }}
  >
    Add a task
  </Button>
</NodeEditor>

When you load another graph into the same editor, put it in a `{#key}` block, so undo starts over.

## Ports

By default links end at the left side of a node and start at the right side, or go from top to bottom with `vertical`. Pass `ports` for a node with more than one way out. A link has its ports in `sourcePort` and `targetPort`, and without a name of its own it has the `label` of the port it starts at.

<NodeEditor
  nodes={checks}
  links={paths}
  ports={(row) =>
    row.id === "check"
      ? [
          { id: "in", kind: "in", side: "left" },
          { id: "good", kind: "out", side: "right", label: "Good" },
          { id: "bad", kind: "out", side: "right", label: "Bad" },
        ]
      : [
          { id: "in", kind: "in", side: "left" },
          { id: "out", kind: "out", side: "right" },
        ]}
  id="id"
  label="name"
  source="from"
  target="to"
  sourcePort="port"
  height={240}
  title="Goods that come in"
/>

## Own content

Use the `node` slot for more than a name, and `nodeWidth` and `nodeHeight` to make room for it. It can't have controls: the whole node takes the press. Edit a node beside the graph, or in a panel.

<NodeEditor {nodes} {links} id="id" label="name" source="from" target="to" nodeHeight={64} height={320} title="Purchases over €50,000">
  <div slot="node" let:node>
    <div>{node.row.kind}</div>
    <strong>{node.label}</strong>
  </div>
</NodeEditor>

## Read-only

Set `readonly` to show the graph without a way to change it. Nodes and links can still be selected.

<NodeEditor {nodes} {links} id="id" label="name" source="from" target="to" linkLabel="when" readonly height={320} title="Purchases over €50,000" />

## View

The whole graph shows if its names can be read at that size. Otherwise it opens at its start, with a map in the corner. Drag the stage to move it, scroll to what is out of view, and pinch, or scroll with Ctrl or Cmd, to zoom. Bind `transform` to read or set the view, and set it to `null` to go back.

Nodes snap to a grid of 8 pixels. Set `snap` for another one, or `0` for none. Set `controls` to `false` to hide the buttons, or `minimap` to `false` to hide the map.

## Empty

<NodeEditor id="id" source="from" target="to" height={160} emptyText="No steps yet" title="Purchases over €50,000" />

## Accessibility

The editor is one tab stop and works as a list, with the nodes and the links as its options.

| Key                    | Does                                                                     |
| ---------------------- | ------------------------------------------------------------------------ |
| Up and Down            | Go through all nodes, or through the links that leave one node           |
| Right and Left         | Go along the links: from a node to its link, and on to the next node     |
| Space, Enter           | Add to the selection, or select only this one                            |
| Shift with an arrow    | Moves the node, and all others that are selected with it                 |
| `C`                    | Starts a link, from the next port each time. Enter ends it at a node     |
| Delete or Backspace    | Removes what is selected                                                 |
| Ctrl or Cmd with `Z`   | Undoes the last edit. With Shift, or with `Y`, makes it again            |
| Ctrl or Cmd with `A`   | Selects all nodes                                                        |
| Escape                 | Cancels a link or a drag, or clears the selection                        |
| `+`, `-` and `0`       | Zoom in and out, and show the whole graph                                |

Each node is read with its links, such as "In the budget? From Request over €50,000. To Site lead approves, Yes; Finance approves, No". Edits are announced. `words` changes the words.

The graph runs from left to right in a right-to-left page too, as other charts do.
