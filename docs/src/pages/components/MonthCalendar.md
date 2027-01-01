---
components: ["MonthCalendar"]
description: A month calendar shows what goes on over a month. Entries of several days are bars across them, and those with a time are lines in their day.
keywords: ["calendar", "month", "schedule", "events", "shifts", "vacations", "releases", "planning", "agenda"]
---

## Default

An entry without a time is a bar, from `start` to the last day, `end`. One with a time that ends on the same day is a line. A day with more than `maxItems` entries shows how many others there are.

A press on a day opens all of its entries, and a press on an entry dispatches `select`. With a keyboard, the arrows go from day to day and on into the next month, and Enter opens a day.

<FileSource src="/framed/MonthCalendar/MonthCalendar" />

### Narrow places

The calendar follows its own width. Below 960px it leaves out the times. Below 672px each entry is a stripe, and the entries of the chosen day stand below the days.

## Dates

`start` and `end` take a string or a `Date`, and `month`, `openDay` and `today` are in local time.

| To show | Use |
| :-- | :-- |
| A whole day | `"2027-03-08"` |
| A time | `"2027-03-08T14:00"` |
| A time in another time zone, shown in local time | `"2027-03-08T14:00Z"` or `"2027-03-08T14:00+02:00"` |
| A time from a `Date` | `new Date(2027, 2, 8, 14)` |
| A whole day from a `Date` | `new Date(2027, 2, 8)` with `allDay: true` |

An end at midnight belongs to the day before, so a shift from 16:00 to 00:00 stays a line in its day. One that goes on into the next day is a bar, with its times in the list of the day.

On the server, set `month` and `today`, so that the page is the same there and in the browser.

## Names of days

Return a holiday or another name from `dayNote`. It stands beside the date, and screen readers read it with the day. `kind: "warning"` adds a mark.

<FileSource src="/framed/MonthCalendar/MonthCalendarNotes" />

## Language

`locale` sets the names, how dates and times are written, and the first day of the week, which `firstDayOfWeek` can override. Every other text is a prop, such as `todayText`.

<FileSource src="/framed/MonthCalendar/MonthCalendarLocale" />

## Which component to use

| To show | Use |
| :-- | :-- |
| What goes on over a month | MonthCalendar |
| The hours of a day, by place or person | [Scheduler](/components/Scheduler) |
| A date to pick | [DatePicker](/components/DatePicker) |
