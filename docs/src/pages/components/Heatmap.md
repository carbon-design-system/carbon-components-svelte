---
components: ["Heatmap"]
description: Heatmap colors the cells of a table by value, to show where two dimensions run high together.
---

<script>
  import { Stack, UserAvatar } from "carbon-components-svelte";
  import { Heatmap } from "carbon-components-svelte/viz";

  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const BLOCKS = ["00–04", "04–08", "08–12", "12–16", "16–20", "20–24"];
  const SHAPE = [4, 9, 58, 66, 41, 17];
  const requests = DAYS.flatMap((day, d) =>
    BLOCKS.map((block, b) => ({
      day,
      block,
      requests: Math.round(SHAPE[b] * (d > 4 ? 0.35 : 1) * (1 + ((d * 7 + b * 3) % 5) / 10) * 100),
    })),
  ).filter((row) => row.day !== "Sun" || row.block !== "00–04");

  const METRICS = ["Latency", "Errors", "Traffic", "Saturation"];
  const R = [
    [1, 0.72, 0.31, 0.64],
    [0.72, 1, -0.12, 0.48],
    [0.31, -0.12, 1, -0.55],
    [0.64, 0.48, -0.55, 1],
  ];
  const correlation = METRICS.flatMap((a, i) => METRICS.map((b, j) => ({ a, b, r: R[i][j] })));

  const PEOPLE = ["Hana Mori", "Farid Rahimi", "Ines Albrecht", "Piotr Nowak"];
  const MINUTES = [
    [null, 15, 240, 60],
    [330, null, 105, 30],
    [150, 45, null, 285],
    [375, 60, 120, null],
  ];
  const waits = PEOPLE.flatMap((who, i) =>
    PEOPLE.map((other, j) => ({ who, other, minutes: MINUTES[i][j] })),
  );

  let selected = null;
</script>

## Basic

Import `Heatmap` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Pass `data` with an `x`, a `y`, and a `value`, each a key or a function. Columns and rows keep the order of the data, and rows of data that land on the same cell are summed. A cell without a value is hatched, so it can't be read as a low one. For a single row of cells, use [HeatStrip](/components/HeatStrip), for the days of a year [CalendarHeatmap](/components/CalendarHeatmap), and to color the cells of your own table, [HeatCell](/components/HeatCell).

<Heatmap data={requests} x="day" y="block" value="requests" title="Requests by day and time" rowHeader="Time" />

## Cell labels

Set `cellLabels` to write each value in its cell, and `format` to say how. A cell without its value in it, or too small for it, says it in a tooltip. Set `valueLabel` to name the value there. It defaults to the name of its property.

<Heatmap data={requests} x="day" y="block" value="requests" title="Requests by day and time" rowHeader="Time" cellLabels />

## Order

Set `xOrder` and `yOrder` to choose the columns and the rows, and their order. Others are left out, and one without data keeps its place.

<Heatmap
  data={requests}
  x="day"
  y="block"
  value="requests"
  xOrder={["Sat", "Sun"]}
  yOrder={["08–12", "12–16", "16–20"]}
  title="Weekend daytime"
  rowHeader="Time"
  cellLabels
/>

## Heads

Fill the `column` and `row` slots to draw the heads of the columns and rows, for example with an avatar, an icon, or a link. `let:column` and `let:row` have the name. Screen readers still read it, whatever the slot draws. A column is then at least as wide as its head.

<Heatmap
  data={waits}
  x="other"
  y="who"
  value="minutes"
  title="Who waits for whom, in minutes"
  rowHeader="Waits"
  cellLabels
>
  <UserAvatar slot="column" let:column size="sm" name={column} />
  <svelte:fragment slot="row" let:row>
    <Stack orientation="horizontal" gap={3}>
      <UserAvatar size="sm" name={row} />
      {row}
    </Stack>
  </svelte:fragment>
</Heatmap>

## Palette and domain

Set `palette` to a sequential hue, `"blue"`, `"purple"`, `"cyan"`, or `"teal"`, or to a diverging one, `"red-cyan"` or `"purple-teal"`. A diverging palette is centered on the middle of `domain`. Without a `domain`, that is zero when the values lie on both sides of it. Set the domain for another middle, or to compare two heatmaps.

<Heatmap
  data={correlation}
  x="a"
  y="b"
  value="r"
  palette="red-cyan"
  domain={[-1, 1]}
  format={{ maximumFractionDigits: 2 }}
  cellLabels
  size="lg"
  title="Correlation between signals"
/>

## Circles

Set `shape` to `"circle"` to show a value by the area of a circle, which also reads in gray. It needs values from zero up.

<Heatmap data={requests} x="day" y="block" value="requests" shape="circle" title="Requests by day and time" rowHeader="Time" />

## Size

Cells are 24, 32, or 48 pixels high, and the columns share the width. A column is never narrower than its header, or than its widest label. Past that the table scrolls inside its box.

<Heatmap data={requests} x="day" y="block" value="requests" palette="teal" size="sm" title="Requests by day and time" rowHeader="Time" />

## Selectable

Set `selectable` to turn the cells into toggle buttons. Bind `selected` or listen for `select`, whose detail has the cell and the rows of `data` summed into it. Activating the selected cell clears the selection.

<Heatmap data={requests} x="day" y="block" value="requests" title="Requests by day and time" rowHeader="Time" selectable bind:selected />

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without `data`, the chart says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack gap={6}>
  <Heatmap x="day" y="block" value="requests" loading title="Requests by day and time" />
  <Heatmap x="day" y="block" value="requests" error title="Requests by day and time" />
  <Heatmap data={[]} x="day" y="block" value="requests" title="Requests by day and time" />
</Stack>

## Accessibility

The heatmap is a table. The `title` is its caption, every cell has a column header and a row header, and `rowHeader` names the column of row headers. A cell holds its value as text, also when it isn't in view, and `noValueText` is read for a cell without one.

When `selectable`, the table is one tab stop. The arrow keys move between the cells that have a value, and Enter or Space selects one. Escape closes the tooltip. Otherwise, a table wider than its box is a tab stop that the arrow keys scroll.
