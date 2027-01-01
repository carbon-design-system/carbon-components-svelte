---
components: ["DateRangePicker"]
description: Date range pickers choose a period for a list or a chart in one control, by a name such as "Last 30 days" or by two days, and change nothing before Apply.
---

<script>
  import { Box, DateRangePicker } from "carbon-components-svelte";
</script>

## Named ranges

The field says the name of the range and its days. The dialog has the names in `presets`, two date fields and two months; "Custom" is on when somebody picks days. Nothing changes before Apply, so a click on a day doesn't start a request.

`value` keeps the `id` of the name, not its days: "Last 30 days" is still the last 30 days tomorrow, also in a saved view or a link. `bind:dates` has the days as `Date`s.

<FileSource src="/framed/DateRangePicker/DateRangePickerBasic" />

`datePresets` has the usual ranges: `today`, `yesterday`, `lastDays(n)`, `nextDays(n)`, `thisWeek`, `lastWeek`, `thisMonth`, `lastMonth`, `thisQuarter`, `lastQuarter`, `thisYear` and `yearToDate`. "This month" is the whole month; with `maxDate` set to today it ends today.

Use this for a list or a chart. In a form, where the two days are two answers, use a [DatePicker](/components/DatePicker#range) with two fields.

## Your own names

The `value` of a preset is a function that gets `today` and `firstDayOfWeek`, and returns the first and the last day. A range is cut to `minDate` and `maxDate`, and is disabled when nothing of it is left.

<FileSource src="/framed/DateRangePicker/DateRangePickerCustomPreset" />

## Two days

Set `value` to `{ from, to }`, as `"2026-12-02"`, for days that stay. Without `presets` the dialog has no names.

<Box width="20rem">
  <DateRangePicker labelText="Period" value={{ from: "2026-10-12", to: "2026-11-06" }} />
</Box>

## Longest range

With `maxRangeDays`, the label of the second field says the limit, longer ranges can't be applied, and longer names are disabled.

<Box width="20rem">
  <DateRangePicker labelText="Log period" maxRangeDays={31} />
</Box>

## Compare

Set `comparable` to offer as many days right before the range. They get a dotted line in the calendar; draw the same line in your chart. `on:change` has them as `before`.

<FileSource src="/framed/DateRangePicker/DateRangePickerCompare" />

## Keyboard

<DocKbd label="Enter" /> on the field opens the dialog, with the focus on the name that is on. <DocKbd label="Escape" /> closes it without a change, and the focus goes back to the field.

## Inline

Set `type` to `"inline"` for a field without a fill or a line that is as wide as its text, such as in a toolbar. In a narrow place, and in a toolbar on a phone, it shows the name of the range without its days.

<FileSource src="/framed/DateRangePicker/DateRangePickerInline" />

## Fluid

The fluid variant cannot be combined with the inline variant.

<Box width="20rem">
  <DateRangePicker fluid labelText="Period" value={{ from: "2026-10-12", to: "2026-11-06" }} />
</Box>

## Sizes

<Box width="20rem">
  <DateRangePicker size="sm" labelText="Small" />
</Box>

<Box width="20rem">
  <DateRangePicker size="xl" labelText="Extra-large" />
</Box>

## States

### Invalid

<Box width="20rem">
  <DateRangePicker labelText="Period" invalid invalidText="Costs start on October 1" value={{ from: "2026-09-12", to: "2026-11-06" }} />
</Box>

### Disabled

<Box width="20rem">
  <DateRangePicker labelText="Period" disabled value={{ from: "2026-10-12", to: "2026-11-06" }} />
</Box>
