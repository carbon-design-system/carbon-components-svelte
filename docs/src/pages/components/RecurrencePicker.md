---
components: ["RecurrencePicker"]
description: Recurrence pickers set how an event repeats, such as every month on the second Tuesday, show the next dates, and read and write an iCalendar RRULE.
---

<script>
  import { Box, Layer, RecurrencePicker } from "carbon-components-svelte";

  const startDate = new Date(2026, 11, 8);
</script>

## Usual rules

Pass the event's `startDate`. The first field offers the usual rules made from it: December 8 gives "Every week on Tuesday" and "Every month on the second Tuesday". When the start date changes, a usual rule moves with it. The picker never reads the clock, so the markup is the same on a server and in a browser.

Below the fields are the rule as a sentence and its next five dates, since a wrong monthly rule often looks right in the first two. Set `previewCount` for another number, or to `0` for none.

<Box maxWidth="30rem">
  <RecurrencePicker {startDate} value="FREQ=MONTHLY;BYDAY=2TU" />
</Box>

## Custom

"Custom" has fields for the interval, the unit, and the weekdays or the day of the month. They start with the rule that was on.

The weekdays start on the locale's first day of the week, which is Sunday for `en-US`, Monday for `de` and Saturday for `ar-EG`. Set `firstDayOfWeek` for another one. Every second week on Sunday and Monday is a different set of dates when weeks start on Sunday, so the picker adds `WKST` to such a rule when the week doesn't start on Monday, the RFC default.

<Box maxWidth="30rem">
  <RecurrencePicker {startDate} value="FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH" />
</Box>

## Value

`value` is an RFC 5545 `RRULE` without the `RRULE:` prefix, such as `FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH`, and an empty string means the event doesn't repeat. `rule` is the same rule as an object, and a `change` event has both.

<FileSource src="/framed/RecurrencePicker/RecurrencePickerBindable" />

## End

An event can repeat forever, until a day, or a number of times. The first day offered is a week after the first date.

`UNTIL` is written as a date, which suits an all-day event. For a timed event, convert it to a UTC date-time in your own code.

<Box maxWidth="30rem">
  <RecurrencePicker {startDate} value="FREQ=WEEKLY;BYDAY=TU;COUNT=5" />
</Box>

## Days some months don't have

A rule on the 29th, 30th or 31st skips the months without that day, as RFC 5545 says. The picker says so, and a button changes the rule to the last day of the month.

<Box maxWidth="30rem">
  <RecurrencePicker startDate={new Date(2026, 11, 31)} value="FREQ=MONTHLY;BYMONTHDAY=31" />
</Box>

## Dates that can't be used

`disabledReason` gets a date and says why it can't be used. Such a date is gray in the list with the reason, and one field asks what to do with all of them: leave them out, or use the next free day. A reason fits in one line with short months, such as "Year-end freeze, Dec 18 – Jan 3". `dayNote` adds a note to a date that can be used.

An `RRULE` has no place for this answer. Store `disabledAction` next to `value`, and pass both to `occurrences` to get the dates that take place.

<FileSource src="/framed/RecurrencePicker/RecurrencePickerDisabledDates" />

## Frequencies

Set `frequencies` to offer fewer.

<Box maxWidth="30rem">
  <RecurrencePicker {startDate} frequencies={["WEEKLY", "MONTHLY"]} value="FREQ=WEEKLY;BYDAY=TU" />
</Box>

## Localization

Weekday and month names, dates, lists and unit words come from `Intl` and follow `locale`. The rest is English by default.

| What | How to change it |
| --- | --- |
| Labels, options and the monthly patterns of "Custom" | Pass any of them in `text`. |
| The usual rules and the sentence above the dates | Pass `summaryText(rule, context)`. `context.format` writes names, dates and lists in the locale. |

<Box maxWidth="30rem">
  <RecurrencePicker
    {startDate}
    locale="de"
    value="FREQ=WEEKLY;BYDAY=TU"
    frequencies={["WEEKLY"]}
    labelText="Wiederholung"
    text={{
      repeats: "Wiederholen",
      doesNotRepeat: "Wiederholt sich nicht",
      custom: "Eigene Regel",
      interval: "Alle",
      unit: "Einheit",
      weekdays: "Am",
      ends: "Endet",
      never: "Nie",
      onDate: "An einem Tag",
      afterCount: "Nach einigen Malen",
      preview: "Nächste Termine",
      more: "und so weiter",
    }}
    summaryText={(rule, { format }) => {
      const days = format.list((rule.byDay ?? []).map(({ day }) => format.weekday(day)));
      return rule.interval === 1 ? `Jede Woche am ${days}` : `Alle ${rule.interval} Wochen am ${days}`;
    }}
  />
</Box>

## Rules the picker can't edit

A `value` that `parseRRule` doesn't support is kept as given until another rule is chosen, and the first field says so.

<Box maxWidth="30rem">
  <RecurrencePicker {startDate} value="FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" />
</Box>

## Parse and format

`parseRRule(text)` returns a rule object, or `null` for text that is not a rule or uses something outside the supported subset. `formatRRule(rule)` writes it back, and `occurrences(rule, startDate, { limit })` lists the dates as local `Date`s with the start's time of day. The dates are counted on the calendar, so a daylight saving change never moves one to a neighboring day.

| Supported | Not supported |
| --- | --- |
| `FREQ` of `DAILY`, `WEEKLY`, `MONTHLY`, `YEARLY` | `HOURLY` and finer frequencies |
| `INTERVAL`, `COUNT`, `UNTIL` as a date or date-time (the date is kept) | `COUNT` together with `UNTIL` |
| `BYDAY`, with `3TU` or `-1FR` on a monthly rule, or a yearly rule with `BYMONTH` | `BYDAY` on a daily rule, `BYDAY` with `BYMONTHDAY` |
| `BYMONTHDAY`, with `-1` for the last day, and `BYMONTH` on a yearly rule | `BYSETPOS`, `BYYEARDAY`, `BYWEEKNO`, `BYHOUR`, `BYMINUTE`, `BYSECOND` |
| `WKST` | `RDATE`, `EXDATE` and `DTSTART`, which belong to the event |

A start that fits no day of the rule is not one of its dates, so a weekly rule on Thursday that starts on a Tuesday begins on the Thursday.

## Disabled

Set `disabled` to `true` to prevent user interaction.

<Box maxWidth="30rem">
  <RecurrencePicker {startDate} disabled value="FREQ=WEEKLY;BYDAY=TU" />
</Box>

## Layering

<Layer>
  <Box padding={5} maxWidth="30rem">
    <RecurrencePicker {startDate} value="FREQ=DAILY" />
  </Box>
</Layer>

## Design

| Do | Why |
| --- | --- |
| Pass `startDate` from the event, as a `Date` built from its local year, month and day. | The usual rules, the monthly patterns and the first date all come from it. |
| Store `value` with the event, next to its start and its time zone. | An `RRULE` has no time zone; the event's does the work, and daylight saving changes keep the local time. |
| When somebody changes one date of an event that repeats, ask once: this one, this and all later ones, or all. | The picker sets the rule for all of them, and can't know which ones the change is for. |
