---
components: ["CalendarHeatmap"]
description: Calendar heatmap shows a value for each day of a year, with a column per week, so weekdays, seasons, and odd days stand out.
keywords: ["contributions", "year", "daily", "github"]
---

<script>
  import { CalendarHeatmap } from "carbon-components-svelte/viz";

  let seed = 11;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const days = Array.from({ length: 351 }, (_, i) => new Date(Date.UTC(2026, 0, 2 + i)))
    .filter((day) => day.getUTCDay() % 6 !== 0)
    .filter((day) => day.getUTCMonth() !== 7 || day.getUTCDate() > 21)
    .map((day) => ({
      day: day.toISOString().slice(0, 10),
      parts: Math.round(5000 + Math.sin(day.getTime() / 3.3e9) * 700 + random() * 1200),
    }));
  const balance = days.map(({ day, parts }) => ({ day, change: parts - 5600 }));

  /** @type {string | null} */
  let selected = "2026-12-11";
</script>

## Basic

Import `CalendarHeatmap` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to find the days that stand out in a year, and what they share, such as a weekday. For up to about 60 days, use a [BarChart](/components/BarChart), which shows how much more one day is than another.

Pass the date in `date`, as a `Date`, a timestamp or an ISO date string, and the number in `value`. Entries of the same day are summed.

<CalendarHeatmap data={days} date="day" value="parts" title="Parts per day, 2026" />

A day without data is a dot, so it can't be read as a low one. The days grow with their place, from 12 to 24 pixels. Where even the smallest don't fit, the year scrolls and starts at the last day with data.

## Year and week

`year` defaults to the year of the latest date. `weekStart` is the first day of the week, 0 for Sunday. It defaults to the first day of the `locale`, which is Sunday when none is set. Set `utc` when a day of your data starts at midnight in UTC and not on the clock of the reader. A date without a time, such as `"2026-12-14"`, is that day either way.

<CalendarHeatmap data={days} date="day" value="parts" weekStart={1} title="Weeks from Monday" />

## Values around a middle

Set `palette` to `"red-cyan"` or `"purple-teal"` for values on both sides of zero. The colors then turn at zero. For another middle, set `domain` to as much on each side of it.

<CalendarHeatmap data={balance} date="day" value="change" palette="purple-teal" format={{ signDisplay: "exceptZero" }} title="Parts per day, more or fewer than planned" />

## Selectable

Set `selectable` to make each day a button. `selected` is the day as `YYYY-MM-DD`. The `select` event has the day, its value and its entries.

<CalendarHeatmap data={days} date="day" value="parts" selectable bind:selected title="Pick a day" />

## Toolbar

Set `toolbar` for a table view, a CSV download and fullscreen. Bind `view` to switch to the table yourself.

<CalendarHeatmap data={days} date="day" value="parts" toolbar title="Parts per day, 2026" />

## Accessibility

The chart is a table with a row per weekday. A screen reader hears the date and the value of each day, or `noValueText`. With `selectable`, the days are one tab stop: Left and Right move by a week, Up and Down by a day, and Home and End go to the first and the last day of the year. Otherwise, a year that scrolls is a tab stop that the arrow keys scroll. Time runs left to right in every language.
