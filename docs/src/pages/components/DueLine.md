---
components: ["DueLine", "DueScale"]
description: Due lines show how long each row of a table has waited and when it is too late, with every row on the same hours.
keywords: ["deadline", "SLA", "queue", "time left"]
---

<script>
  import { Box, DueLine, DueScale } from "carbon-components-svelte";

  const time = (clock) => Date.parse(`2026-11-03T${clock}:00Z`);
  const range = { from: time("13:00"), to: time("21:00"), now: time("16:30") };
</script>

## Basic

Put a `DueLine` in a column of a [DataTable](/components/DataTable) and a `DueScale` in its header. Give all of them the same `from`, `to` and `now`. The gray line runs from `since` to now, and the blue one from now to `due`.

<FileSource src="/framed/DueLine/DueLineTable" />

| Do | Why |
| :--- | :--- |
| Sort the rows by when they are due | The blue ends form a staircase, and the next row is on top |
| Write the time in a column of its own | Both parts are drawings, hidden from screen readers |
| Set `labelText` on `DueScale` | It names the column for screen readers |
| Give the column most of the width | An hour with no room for its label is left out |

## States

The line turns into a red block 30 minutes before it is too late. Set `soon` to change the minutes. A red block after now is nearly too late, and one before it is too late.

Set `urgent` for what can't wait, and `settledAt` for what is done. The slot stands at that time, such as the avatar of the person who settled it. Without a slot, a dot does.

<FileSource src="/framed/DueLine/DueLineStates" />

## Follow the clock

Leave out `now` to follow the clock. All lines and hours on the page move together, at the start of each minute.

```svelte
<DueLine {from} {to} since={request.createdAt} due={request.dueAt} />
```

## Outside a table

In a table, the line is as tall as its row. Set `size` to control its height anywhere else. The default is `"md"`.

<Box maxWidth="30rem">
  <DueScale {...range} timeZone="UTC" locale="de" />
  <DueLine {...range} size="sm" since={time("13:40")} due={time("17:15")} />
  <DueLine {...range} size="sm" since={time("14:10")} due={time("18:00")} />
  <DueLine {...range} size="sm" since={time("14:45")} due={time("18:15")} />
</Box>

## Hours

`DueScale` shows every full hour. Set `hours` to choose them, `formatOptions` to change how they are written, and `locale` and `timeZone` so that the server and the client write the same text.

<Box maxWidth="30rem">
  <DueScale
    {...range}
    hours={[time("14:00"), time("18:00"), time("20:00")]}
    formatOptions={{ hour: "numeric" }}
    timeZone="UTC"
    locale="en-US"
  />
</Box>
