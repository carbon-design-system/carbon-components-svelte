---
components: ["DateTimePicker"]
description: Date and time pickers take a day and a time as one answer, such as the start and the end of an event, with one label and one message.
---

<script>
  import { Box, DateTimePicker } from "carbon-components-svelte";
</script>

## Basic

One field for a date and a time. The calendar picks the day, and then the focus goes to the time if that is empty. The time is typed in any way, such as 9, 930, 2pm or 14h30, or comes from the list.

`value` is the date and the time on the clock, as `"2026-12-12T23:00"`, like an `<input type="datetime-local">`. It is `""` until both are filled.

<Box width="20rem">
  <DateTimePicker labelText="Starts" value="2026-12-12T23:00" helperText="In Frankfurt (CET)" />
</Box>

A date with a time after it, pasted or typed into the date, fills both: "2026-12-12T23:00" or "Dec 12, 2026 at 11 PM".

Use this when the two are one answer. For a day alone use a [DatePicker](/components/DatePicker), for a time alone a [TimePicker](/components/TimePicker#typed-times), and to choose among free times a [TimeSlotPicker](/components/TimeSlotPicker).

## Start and end

Give the end the start in `after`:

- Each time in the list says how long it takes, and the length stands below the field.
- A time before the start's, such as 2:30 AM after 11:00 PM, is on the next day. A day somebody has picked stays.
- The end moves with the start and keeps its length. This changes the bound `value` and sends no `change` event.
- An end before its start is an error.

<FileSource src="/framed/DateTimePicker/DateTimePickerStartEnd" />

`durationText` writes the length, and `beforeStartText` the error.

## Earliest and latest

Set `min` and `max` in the same form as `value`. The calendar disables the other days, and the list leaves out the other times of the first and the last day. Typed ones get an error. `rangeInvalidText` gets both in words.

<FileSource src="/framed/DateTimePicker/DateTimePickerRange" />

## Time zones

The field has no time zone. Say which one it is in `helperText`, and add it when you save the value.

A `value` with a zone, such as `"2026-12-12T23:00Z"`, shows an empty field, since the time on the clock could be another one. It stays as it is until somebody edits the field. Seconds are fine, and are left out.

## Form

With `name`, the form gets the one `value`. A field with only a date, or only a time, blocks the form and asks for the other.

<FileSource src="/framed/DateTimePicker/DateTimePickerForm" />

## Locale

The order of day, month and year, the placeholder and the clock follow `locale`, or the one of `setLocaleContext`. Without either they are English.

<Box width="20rem">
  <DateTimePicker locale="de" labelText="Beginn" dateLabelText="Datum" timeLabelText="Uhrzeit" value="2026-12-12T23:00" />
</Box>

## Keyboard

<DocKbd label="Tab" /> goes from the date to the time. <DocKbd label="Down" /> in the date goes into the calendar, and in the time it opens the list. <DocKbd label="Enter" /> takes the day or the time, and <DocKbd label="Escape" /> closes the calendar or the list.

## Fluid

The date has the label of the field, and the time has `timeLabelText`.

<Box width="20rem">
  <DateTimePicker fluid labelText="Ends" after="2026-12-12T23:00" value="2026-12-13T02:30" />
</Box>

## Sizes

<Box width="20rem">
  <DateTimePicker size="xs" labelText="Extra-small" value="2026-12-12T23:00" />
</Box>

<Box width="20rem">
  <DateTimePicker size="sm" labelText="Small" value="2026-12-12T23:00" />
</Box>

<Box width="20rem">
  <DateTimePicker size="xl" labelText="Extra-large" value="2026-12-12T23:00" />
</Box>

## States

The field finds these errors itself, each at the part that is wrong: a text that isn't a date or a time, an empty part once the focus leaves the field, and a value outside `min` and `max`. Every text is a prop.

### Invalid

`invalid` is for your own checks. It marks both parts.

<Box width="20rem">
  <DateTimePicker labelText="Starts" invalid invalidText="Another upgrade runs until 1:00 AM" value="2026-12-12T23:00" />
</Box>

### Warning

<Box width="20rem">
  <DateTimePicker labelText="Ends" warn warnText="Daily statements run until 12:40 AM" value="2026-12-13T00:30" />
</Box>

### Disabled

<Box width="20rem">
  <DateTimePicker labelText="Starts" disabled value="2026-12-12T23:00" />
</Box>

### Read-only

<Box width="20rem">
  <DateTimePicker labelText="Starts" readonly value="2026-12-12T23:00" />
</Box>
