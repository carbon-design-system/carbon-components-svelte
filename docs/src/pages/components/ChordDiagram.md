---
components: ["ChordDiagram"]
description: Chord diagram shows how much a few names send to each other, with both directions of a pair in one ribbon.
keywords: ["flow", "exchange", "matrix", "circle", "ribbon"]
---

<script>
  import { ChordDiagram } from "carbon-components-svelte/viz";

  /** @type {Array<[string, string, number]>} */
  const sent = [
    ["Turin", "Porto", 420],
    ["Turin", "Lyon", 910],
    ["Turin", "Ghent", 640],
    ["Turin", "Gdansk", 380],
    ["Porto", "Turin", 210],
    ["Porto", "Lyon", 330],
    ["Porto", "Ghent", 120],
    ["Lyon", "Turin", 560],
    ["Lyon", "Porto", 140],
    ["Lyon", "Ghent", 470],
    ["Ghent", "Turin", 180],
    ["Ghent", "Lyon", 260],
    ["Ghent", "Gdansk", 520],
    ["Gdansk", "Turin", 290],
    ["Gdansk", "Ghent", 610],
  ];
  const pallets = sent.map(([from, to, count]) => ({ from, to, count }));

  let selected = "Lyon";
</script>

## Basic

Import `ChordDiagram` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to see who sends the most to whom. With more than about eight names the ribbons are hard to follow, so use [Heatmap](/components/Heatmap).

Pass one row per direction. Rows of the same direction are summed. The part of the circle a name has goes with what it sends, and so does its end of each ribbon. A ribbon has the color of the name that sends more.

<ChordDiagram data={pallets} source="from" target="to" value="count" toolbar title="Pallets between sites" subtitle="Pallets in 2026" />

## Order

The names stand in the order of the data, clockwise from the top. Set `order` to change it.

<ChordDiagram data={pallets} source="from" target="to" value="count" order={["Porto", "Lyon", "Turin", "Ghent", "Gdansk"]} title="From south to north" subtitle="Pallets in 2026" />

## Size

Set `diameter` for the circle. In a narrow place the circle gets smaller and the text stays as large as it is.

<ChordDiagram data={pallets} source="from" target="to" value="count" diameter={160} title="Pallets between sites" />

## Select

Set `selectable` to select a name. The `select` event has its `links`, each with both amounts and its `rows`.

<ChordDiagram data={pallets} source="from" target="to" value="count" selectable bind:selected title="Pallets between sites" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<ChordDiagram source="from" target="to" value="count" diameter={160} loading title="Pallets between sites" />

<ChordDiagram source="from" target="to" value="count" diameter={160} emptyText="No pallets yet" title="Pallets between sites" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per name. The arrow keys go around the circle, and each name is read with what it sends and receives, such as "Porto: 660. From Turin 420, Lyon 140. To Lyon 330, Turin 210, Ghent 120". Enter or Space selects. The description names the largest link. `summary` changes the words.

The data table has a row for each name that sends and a column for each that receives. In high contrast, each ribbon has an outline.
