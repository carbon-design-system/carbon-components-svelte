---
components: ["Scheduler"]
description: Scheduler shows places by time, such as the doors of a depot, the bays of a workshop or meeting rooms, with blocks that people move.
keywords: ["gantt", "planner", "calendar", "resources", "drag and drop"]
---

<script>
  import { Scheduler } from "carbon-components-svelte";

  const rooms = [
    { id: "elbe", text: "Elbe", detail: "8" },
    { id: "weser", text: "Weser", detail: "4" },
    { id: "havel", text: "Havel", off: "Painters until noon" },
  ];
  const meetings = [
    { id: 1, row: "elbe", from: 540, to: 600, text: "Budget" },
    { id: 2, row: "elbe", from: 660, to: 750, text: "Interviews" },
    { id: 3, row: "weser", from: 570, to: 615, text: "Release" },
    { id: 4, row: "weser", from: 780, to: 840, text: "Design review" },
  ];
</script>

## Basic

Set `rows` to the places and `items` to the blocks. Times are numbers. By default they are minutes from midnight, so 9 o'clock is 540. Set `spans` to the time to show.

Set `off` on a row to say why nothing can go there.

<Scheduler
  labelText="Rooms"
  rows={rooms}
  items={meetings}
  spans={[{ from: 480, to: 1020 }]}
  locale="en-GB"
/>

The plan is one tab stop. The arrow keys go from block to block. The plan scrolls sideways where the ticks don't fit, and the names of the rows stay. Set `tickWidth` for more or less room.

## Moving blocks

Set `movable` on the blocks that can move. Leave it out for what has begun. Drag a block, or press Enter to take it, the arrow keys to move it and Enter to put it down. With Shift it goes from tick to tick. Escape puts it back.

`Scheduler` draws and moves, and doesn't solve anything. While a block is held, `held` is where it would land. Work out who has to wait and pass new `items`, so people see the result before they let go. Set `was` on a block that waits to fill the time with stripes. On `move`, give the block its new place.

A block that lands inside another movable one goes to its start. It never lands on a block that can't move. `gap` keeps time free between two blocks, `snap` limits where a block can start, and `fits` says which rows suit it.

<FileSource src="/framed/Scheduler/SchedulerDoors" />

A finger scrolls the plan and doesn't drag. Always offer a second way that takes one press, such as the list in this example. To show a place from the list without moving the block yet, set `held`.

## Days

Set a span for each day. The nights between them have no width, and a block that goes over one keeps its length. Set `closed` on a span, such as a holiday, to draw it as a narrow strip.

Use the `tick` slot for the days, and `format` to write the day in the text for screen readers.

<FileSource src="/framed/Scheduler/SchedulerDays" />

## Kinds

Set `kind` to show the state of a block: `"done"`, `"active"`, `"error"`, or `"neutral"` for one of another sort. Set `deadline` to draw a thick line at an end that can't be later.

<Scheduler
  labelText="Machines"
  rows={[{ id: 1, text: "Press 1" }]}
  items={[
    { id: 1, row: 1, from: 480, to: 570, text: "Done", kind: "done" },
    { id: 2, row: 1, from: 585, to: 675, text: "Active", kind: "active" },
    { id: 3, row: 1, from: 690, to: 780, text: "Planned" },
    { id: 4, row: 1, from: 795, to: 885, text: "Error", kind: "error" },
    { id: 5, row: 1, from: 900, to: 1005, text: "Neutral", kind: "neutral", deadline: true },
  ]}
  spans={[{ from: 480, to: 1020 }]}
  now={630}
  locale="en-GB"
/>

Use the `item` slot for other content. It gets the `width` of the block in pixels.

## Sizes

Rows are 40 pixels high by default. Set `size` to `"sm"` for 32 pixels or `"lg"` for 48.
