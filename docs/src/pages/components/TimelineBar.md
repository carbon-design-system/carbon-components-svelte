---
components: ["TimelineBar", "TimelineAxis"]
description: Timeline bar shows the start and end of a row as a bar on one axis of time, so people can see what overlaps, what is late and what comes next.
keywords: ["gantt", "schedule", "roadmap", "date range"]
---

## In a data table

Import `TimelineAxis`, `TimelineBar` and `timelineSpan` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

`timelineSpan` takes all dates and returns the days that the axis and the bars share. Give the column the span's `width`, put a `TimelineAxis` in the `headerBelow` slot of a [DataTable](/components/DataTable), and a `TimelineBar` in its cells. Pin the column with the names, so that they stay while the timeline scrolls.

<FileSource src="/framed/TimelineBar/TimelineBarTable" />

The table starts at today when today would be out of view. The dates of a bar stay at the edge of the table while the bar is out of view, so each row always says when it is.

For rows with several spans, such as what a machine did all day, use a [StateTimeline](/components/StateTimeline).

Use the start date as the `key` of the column, so that sorting it sorts by start.

## Dates

A date is ISO text such as `"2026-06-17"`, or a `Date` on the reader's day. `end` is the last day of the work. A date more than 50 years from today, such as `"9999-12-31"`, counts as none.

| Row | Bar | Text |
| :--- | :--- | :--- |
| Started | Filled | "Apr 20 to Aug 14" |
| Not started | Outline | "Jul 6 to Sep 25" |
| `done` | Gray | "Jan 12 to Mar 27" |
| `end` has passed without `done` | Red, with stripes up to today | "Feb 9 to May 29, 19 days late" |
| `start` and `end` on one day | Diamond | "Jun 24" |
| No `end` | Fades out at today | "From Mar 2, no end date" |
| No `start` | None | "No dates" |

An end in another year has its year. Show the status in its own column too, so that color is not the only sign.

## Zoom

Set `zoom` to `"weeks"`, `"months"` or `"quarters"`. The day in the middle of the view stays there. `scrollToToday()` of the axis brings today back.

```svelte
<script>
  let axis;
  let zoom = "months";

  $: span = timelineSpan(
    rows.flatMap((row) => [row.start, row.end]),
    { zoom },
  );
</script>

<Button kind="ghost" on:click={() => axis.scrollToToday()}>Today</Button>

<TimelineAxis bind:this={axis} {span} />
```

Today is the reader's day. Pass `today` for a fixed one, such as on a page that a server renders.

## Accessibility

Screen readers read the dates of each row. The axis is hidden from them, as each row has its own dates. Use `translateWithId` to change the texts, and `locale` for the dates.
