---
components: ["StateTimeline"]
description: State timeline shows what each of several things was doing and when, such as machines that run, wait, or stand still, as a row of spans each.
keywords: ["status", "history", "swimlane", "gantt", "spans", "shift"]
---

<script>
  import { LineChart, StateTimeline } from "carbon-components-svelte/viz";

  const at = (/** @type {number} */ hour) => new Date(2026, 11, 14, 0, hour * 60);
  const spans = [
    ["Press 3", "Setup", 6, 6.75],
    ["Press 3", "Running", 6.75, 22],
    ["Press 4", "Setup", 6, 7],
    ["Press 4", "Running", 7, 11],
    ["Press 4", "Slow", 11, 13.33],
    ["Press 4", "Stopped", 13.33, 15.67],
    ["Press 4", "Running", 15.67, 22],
    ["Welder", "Running", 6.25, 14.1],
    ["Welder", "Waiting", 14.1, 16.2],
    ["Welder", "Running", 16.2, 22],
  ].map(([machine, state, from, to]) => ({
    machine,
    state,
    from: at(Number(from)),
    to: at(Number(to)),
  }));
  const states = {
    Running: "success",
    Setup: "info",
    Slow: "warning",
    Waiting: "neutral",
    Stopped: "error",
  };
  const shifts = [
    { place: "Yard", person: "Olga", from: "2026-12-01", to: "2026-12-07" },
    { place: "Yard", person: "Tom", from: "2026-12-07", to: "2026-12-14" },
    { place: "Yard", person: "Noor", from: "2026-12-14", to: "2026-12-21" },
    { place: "Dock", person: "Noor", from: "2026-12-01", to: "2026-12-10" },
    { place: "Dock", person: "Olga", from: "2026-12-10", to: "2026-12-21" },
  ];
  const parts = [410, 432, 425, 440, 418, 431, 305, 198, 206, 402, 433, 421, 437, 428, 419, 430, 424].map(
    (count, i) => ({ time: at(6 + i), parts: count }),
  );

  const operators = {
    "Press 3": { person: "Olga", parts: 6120 },
    "Press 4": { person: "Tom", parts: 4380 },
    Welder: { person: "Noor", parts: 5740 },
  };

  /** @type {string | null} */
  let selected = "Press 4/5";
</script>

## Basic

Import `StateTimeline` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to compare what several things were doing at the same time. For one span per row, such as a task in a table, use a [TimelineBar](/components/TimelineBar). When only the total per state matters, use a [StackedBar](/components/StackedBar).

Pass one entry per span, with its `row`, its `state`, its `start` and its `end`. A time is a `Date`, a timestamp or an ISO date string. Without `states`, each state takes a color in turn.

<StateTimeline data={shifts} row="place" state="person" start="from" end="to" size="lg" title="On call" />

A name stands in its span where the whole of it fits. The legend and the tooltip have every name.

## States

Set `states` to the color of each state, in the order of the legend. Five names also give a span its shape, so nobody has to tell green from red:

- `"success"` is thin and has no name, as most of the time it needs no attention.
- `"warning"` is striped.
- `"error"` is a full block.
- `"info"` and `"neutral"` are hollow.

<StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} title="Machines" />

## Highlight

Set `highlight` to the rows or the states to talk about. The rest turn gray.

<StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} highlight={["Press 4"]} title="Press 4 stopped for its seals" />

## One time axis for several charts

Give the charts of one period the same room for their names with `labelWidth`, and the same `syncId`. The same moment is then at the same place in each, and all of them mark the moment under the pointer.

<div>
  <StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} labelWidth={64} syncId="docs-day" title="Machines" />
  <LineChart data={parts} x="time" y="parts" syncId="docs-day" height={180} margin={{ left: 64, right: 16 }} title="Parts per hour" />
</div>

## Time range

`domain` sets the first and the last moment. A span that goes past it is cut, and its tooltip keeps its own times. Set `utc` to read and write times in UTC.

<StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} domain={[at(12), at(18)]} title="Machines, from 12 to 6 PM" />

## Columns

Set `columns` to write fields of each row beside the time, such as who works there. The entries in `data` are spans, so the fields of a row come from `rowData`: an object with the names of the rows as keys, or a function that gets the name. A name that `rowData` leaves out has empty cells, and one that isn't in `data` adds no row.

A column has a `key`, a `header`, an `align`, and a `format` for numbers. It is after the time, or between the names and the time with `place: "start"`. `rowHeader` is the header of the names. Fill the `cell` slot for anything but text. It gets the `row`, the `column`, the `value`, and the `formattedValue`.

<StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} rowHeader="Machine" columns={[{ key: "person", header: "Operator", place: "start" }, { key: "parts", header: "Parts", align: "end" }]} rowData={operators} title="Machines" />

The time keeps at least 240 pixels. When the columns need more than the rest, the chart scrolls sideways and the names stay. In a chart below 480 pixels, the values are in the tooltip of a span.

## Closed time

Set `closed` to the time in which nothing happens, such as a break. Each range has a `from` and a `to`, and a day without a time counts to its end. A `label` is in the legend.

<StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} closed={[{ from: at(12), to: at(12.75), label: "Lunch" }]} title="Machines" />

## Selectable

Set `selectable` to make each span a button. `selected` is the row and the index of the span in `data`. The `select` event has the span and its entry.

<StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} selectable bind:selected title="Pick a span" />

## Size

Rows are 8, 20 or 28 pixels high. The smallest has no names in its spans.

<StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} size="sm" title="Machines" />

## Toolbar

Set `toolbar` for a table view, a CSV download and fullscreen. Bind `view` to switch to the table yourself.

<StateTimeline data={spans} row="machine" state="state" start="from" end="to" {states} toolbar title="Machines" />

## Accessibility

The chart is a table with a row per name. A screen reader hears the state, the times and the duration of each span, and hears the labeled closed time once. With `selectable`, the spans are one tab stop: Left and Right move along a row, and Up and Down to the nearest span of another row. While the columns don't fit, the chart is a tab stop too, and the arrow keys scroll it. Time runs left to right in every language.
