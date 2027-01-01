---
components: ["EventTimeline"]
description: Event timeline shows what happened when, such as alarms and repairs, as marks on one time axis with a row for each kind.
keywords: ["history", "incidents", "alarms", "log", "deploys", "dot plot"]
---

<script>
  import { EventTimeline, LineChart } from "carbon-components-svelte/viz";

  const at = (/** @type {number} */ day, hour = 0) =>
    new Date(2026, 11, day, 0, hour * 60);
  const events = [
    ["Settings", "Press 4", 8, 6, "Pressure up to 210 bar"],
    ["Settings", "Press 4", 10, 6, "Pressure back to 205 bar"],
    ["Repairs", "Press 4", 9, 10, "New hose"],
    ["Repairs", "Welder", 11, 15.5, "New nozzle"],
    ["Alarms", "Press 4", 8, 17, "Too hot"],
    ["Alarms", "Press 4", 11, 13.5, "Pressure low"],
    ["Alarms", "Press 4", 11, 14.25, "Pressure low"],
    ["Alarms", "Welder", 12, 21, "Too hot"],
    ["Alarms", "Press 4", 13, 11.5, "Pressure low"],
    ["Alarms", "Press 4", 14, 11.5, "Pressure low"],
    ["Alarms", "Press 4", 14, 12, "Pressure low"],
    ["Alarms", "Press 4", 14, 13.25, "Stopped by itself"],
    ["Checks", "Press 4", 8, 14, "Daily check"],
    ["Checks", "Welder", 9, 14, "Daily check"],
    ["Checks", "Press 4", 10, 14, "Daily check"],
    ["Checks", "Welder", 11, 14, "Daily check"],
    ["Checks", "Press 4", 12, 14, "Daily check"],
    ["Checks", "Welder", 13, 14, "Daily check"],
  ].map(([kind, machine, day, hour, text]) => ({
    kind,
    machine,
    time: at(Number(day), Number(hour)),
    text,
  }));
  const kinds = {
    Settings: "info",
    Repairs: "success",
    Alarms: "error",
    Checks: "neutral",
  };
  const pressure = Array.from({ length: 80 }, (_, i) => ({
    time: at(8, i * 2),
    bar: Math.round(210 - Math.max(0, i - 40) * 0.4 + Math.sin(i * 1.7) * 2 - Math.max(0, i - 76) * 12),
  }));

  /** @type {string | null} */
  let selected = "Alarms/8";
</script>

## Basic

Import `EventTimeline` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to see what happened when, and what came before it. When it matters who did something and how long it took, use [ActivityLanes](/components/ActivityLanes). When each thing is always in one state, use a [StateTimeline](/components/StateTimeline).

Pass one entry per event. `at` is its time: a `Date`, a timestamp or an ISO date string. `kind` gives it a row and a color, and `label` says what happened.

<EventTimeline data={events} at="time" kind="kind" label="text" {kinds} title="Press 4 and the welder" />

Events that would touch are one mark with a number. Its tooltip lists the first six.

## Rows

Set `row` to have a row for something else, such as a machine. A shape and the legend then tell the kinds apart. A mark for events of different kinds has the color of an `"error"` among them, else of a `"warning"`, else none.

<EventTimeline data={events} at="time" kind="kind" row="machine" label="text" {kinds} title="By machine" />

## One time axis for several charts

Give the charts of one period the same `domain`, the same room for their names with `labelWidth`, and the same `syncId`. The same moment is then at the same place in each, and all of them mark the moment under the pointer.

<div>
  <LineChart data={pressure} x="time" y="bar" zero={false} syncId="docs-week" height={160} margin={{ left: 64, right: 16 }} title="Pressure, bar" />
  <EventTimeline data={events} at="time" kind="kind" label="text" {kinds} domain={[at(8), at(14, 14)]} labelWidth={64} syncId="docs-week" title="Events" />
</div>

## Selectable

Set `selectable` to make each mark a button. `selected` is the row and the index of one event in `data`. The `hover` and `select` events have `events`, a list of all that the mark stands for.

<EventTimeline data={events} at="time" kind="kind" label="text" {kinds} selectable bind:selected title="Pick an event" />

## Size

Marks are 8, 12 or 16 pixels. The smallest has no numbers.

<EventTimeline data={events} at="time" kind="kind" label="text" {kinds} size="sm" title="Small" />

<EventTimeline data={events} at="time" kind="kind" label="text" {kinds} size="lg" title="Large" />

## Translate

`words` replaces the words of the tooltip, of the CSV file, and for screen readers. `rowHeader` says what the rows are.

<EventTimeline data={events} at="time" kind="kind" label="text" {kinds} rowHeader="Art" words={{ events: (count) => `${count} Ereignisse`, more: (count) => `${count} weitere` }} locale="de" title="Ereignisse" />

## Toolbar

Set `toolbar` for a table view, a CSV download and fullscreen. Bind `view` to switch to the table yourself.

<EventTimeline data={events} at="time" kind="kind" label="text" {kinds} toolbar title="Events" />

## Accessibility

The chart is a table with a row per name. A screen reader hears what happened and when, and for a mark with a number also how many events there are. With `selectable`, the marks are one tab stop: Left and Right move along a row, and Up and Down to the nearest mark of another row. Time runs left to right in every language.
