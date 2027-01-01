---
components: ["GanttChart"]
description: Gantt chart shows a plan as bars on one time axis, with links between the tasks that wait for each other, so people can see what a late task holds up.
keywords: ["plan", "schedule", "project", "dependencies", "roadmap", "milestones"]
---

<script>
  import { GanttChart } from "carbon-components-svelte/viz";

  const tasks = [
    { id: "bay", name: "Clear the bay", stream: "Hall", start: "2026-11-02", end: "2026-11-13", done: 1 },
    { id: "floor", name: "Pour the floor", stream: "Hall", start: "2026-11-16", end: "2026-12-04", done: 1, after: "bay" },
    { id: "power", name: "Lay the power line", stream: "Hall", start: "2026-11-23", end: "2026-12-09", done: 0.7, after: "bay" },
    { id: "test", name: "Test the power line", stream: "Hall", start: "2026-12-10", end: "2026-12-16", done: 0, after: "power" },
    { id: "build", name: "Build the press", stream: "Press", start: "2026-11-02", end: "2026-12-11", done: 1 },
    { id: "accept", name: "Accept at the supplier", stream: "Press", start: "2026-12-14", end: "2026-12-18", done: 0.2, after: "build" },
    { id: "ship", name: "Ship to Porto", stream: "Press", start: "2027-01-04", end: "2027-01-08", done: 0, after: "accept" },
    { id: "connect", name: "Connect", stream: "Press", start: "2027-01-11", end: "2027-01-20", done: 0, after: ["ship", "floor", "test"] },
    { id: "first", name: "First shift", stream: "Start", start: "2027-01-25", end: "2027-01-25", done: 0, after: "connect" },
  ];
  const night = [
    { name: "Stop the line", start: "2026-12-14T22:00", end: "2026-12-14T22:30", done: 1 },
    { name: "Change the pump", start: "2026-12-14T22:30", end: "2026-12-15T02:00", done: 0.4, after: 0 },
    { name: "Fill the oil", start: "2026-12-15T02:00", end: "2026-12-15T03:15", done: 0, after: 1 },
    { name: "Start the line", start: "2026-12-15T04:00", end: "2026-12-15T04:00", done: 0, after: 2 },
  ];

  const plan = tasks.map((task, i) => ({
    ...task,
    owner: ["Rita Sousa", "Tom Berg", "Ana Pires"][i % 3],
    cost: [18000, 64500, 22750, 4000, 310000, 12500, 38900, 26000, 0][i],
  }));
  const closed = [
    ...["2026-11-07", "2026-11-14", "2026-11-21", "2026-11-28", "2026-12-05", "2026-12-12", "2026-12-19", "2027-01-09", "2027-01-16", "2027-01-23"].map((day) => ({
      from: day,
      to: new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10),
    })),
    { from: "2026-12-24", to: "2027-01-03", label: "Plant closed" },
  ];

  /** @type {string | number | null} */
  let selected = "power";
</script>

## Basic

Import `GanttChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to see what waits for what. When only the dates matter, next to other columns, use a [TimelineBar](/components/TimelineBar) in a DataTable.

Pass one entry per task. `start` and `end` are its dates: ISO text, a `Date` or a timestamp. `dependsOn` has the ids of the tasks that have to be over before it starts.

<GanttChart data={tasks} id="id" label="name" start="start" end="end" dependsOn="after" title="Plan" />

A day without a time counts to its end. A task that starts and ends on the same day is a diamond. One without a start or an end has a row, but no bar.

A pointer on a task keeps what it waits for and what waits for it, and fades the rest.

## Progress

Set `progress` to how much of a task is done, from 0 to 1, and `today` to the current time. A task that should be done by then is late, and stripes go on to today. A link is red when a task starts before what it waits for is over, unless one of the two is done. The tooltip says so too.

<GanttChart data={tasks} id="id" label="name" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" title="Plan" />

`today` has no default, so a page that a server renders is the same in the browser. Without `progress`, no task is late.

| Task | Bar |
| :--- | :--- |
| Done | Gray |
| In progress | Filled up to `progress` |
| Planned | Outline |
| Late | Red, and the text next to it says by how many days |

## Workstreams

Set `group` to put the tasks of a workstream together, below its name.

<GanttChart data={tasks} id="id" label="name" group="stream" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" title="Plan" />

In a chart below 480 pixels, the names are above the bars.

## Highlight

Set `highlight` to the tasks or the workstreams to talk about. Their names are bold and their bars keep their colors. The bars of the rest turn gray.

<GanttChart data={tasks} id="id" label="name" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" highlight={["power", "test", "connect"]} title="The power line is late, and the press needs it" />

## Columns

Set `columns` to write fields of the data beside the bars, such as who does a task. A column has a `key`, a `header`, an `align`, and a `format` for numbers. It is after the bars, or between the names and the bars with `place: "start"`. Fill the `cell` slot for anything but text. It gets the `task`, the `column`, the `value`, and the `formattedValue`.

<GanttChart data={plan} id="id" label="name" group="stream" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" columns={[{ key: "owner", header: "Owner", place: "start" }, { key: "cost", header: "Cost", align: "end", format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 } }]} title="Plan" />

The bars keep at least 240 pixels. When the columns need more than the rest, the chart scrolls sideways and the names stay. In a chart below 480 pixels, the values are in the tooltip of a task.

## Closed time

Set `closed` to the time in which nobody works. Each range has a `from` and a `to`, and a day without a time counts to its end. A `label` is at the top of its band, or in the legend when it has no room there. Leave it out for weekends. The bands don't move a task, and a late task counts closed days too.

<GanttChart data={plan} id="id" label="name" group="stream" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" {closed} title="Plan" />

## Hours

A plan of less than two days has hours on its axis. Without `id`, `dependsOn` refers to the index of a task.

<GanttChart data={night} label="name" start="start" end="end" progress="done" dependsOn="after" today="2026-12-15T01:00" words={{ today: "Now" }} title="One night" />

## Part of a plan

Set `domain` to the time that is shown. Tasks before or after it keep their rows.

<GanttChart data={tasks} id="id" label="name" group="stream" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" domain={["2026-12-07", "2027-01-11"]} title="Five weeks" />

## Selectable

Set `selectable` to make each task a button, such as to show its details in a panel.

<GanttChart data={tasks} id="id" label="name" group="stream" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" selectable bind:selected title="Pick a task" />

## Translate

`words` replaces the words of the chart, and `locale` writes the dates.

<GanttChart data={tasks} id="id" label="name" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" words={{ today: "Heute", done: "Fertig", running: "In Arbeit", planned: "Geplant", late: "Verspätet", waitsFor: "Wartet auf", lateBy: (days) => `${days} Tage zu spät` }} locale="de" title="Plan" />

## Toolbar

Set `toolbar` for a table view, a CSV download and fullscreen. Bind `view` to switch to the table yourself.

<GanttChart data={tasks} id="id" label="name" group="stream" start="start" end="end" progress="done" dependsOn="after" today="2026-12-14" toolbar title="Plan" />

## Accessibility

The chart is a table with a row per task. A screen reader hears its dates, its state, how much is done and what it waits for, and hears the labeled closed time once. With `selectable`, the tasks are one tab stop, and the arrow keys go from task to task. While the columns don't fit, the chart is a tab stop too, and the arrow keys scroll it. Time runs left to right in every language.
