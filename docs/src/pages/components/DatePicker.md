---
components: ["DatePicker", "DatePickerInput", "DatePickerSkeleton", "FluidDatePickerSkeleton"]
description: Date pickers collect dates through simple typed fields, single calendars, or range calendars, with formatting, constraints, validation states, and fluid layouts.
---

<script>
  import { AILabel, Box, DatePicker, DatePickerInput, DatePickerSkeleton, FluidDatePickerSkeleton, Layer, TooltipIcon } from "carbon-components-svelte";
  import Information from "carbon-icons-svelte/lib/Information.svelte";
</script>

## Calendar types

DatePicker supports eight `datePickerType` values: `"simple"` (default, no calendar), `"single"`, `"multiple"`, `"range"`, `"month"`, `"quarter"`, `"year"`, and `"week"`.

### Simple

The default `datePickerType` renders a text field without a dropdown calendar.

<DatePicker>
  <DatePickerInput labelText="Subscription renewal date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Single

Set `datePickerType` to `"single"` for one date with a dropdown calendar. Use a single DatePickerInput; clicking the field or calendar icon opens the calendar to pick one day. Bind `value` to read or set the formatted date string.

From the keyboard, <DocKbd label="Down" /> in the field moves focus into the calendar, the arrow keys move by day and week, <DocKbd label="PageUp" /> and <DocKbd label="PageDown" /> move by month (by year with <DocKbd label="Shift" />), and <DocKbd label="Home" /> and <DocKbd label="End" /> go to the start and end of the week. <DocKbd label="Enter" /> or <DocKbd label="Space" /> picks the focused day and closes the calendar. <DocKbd label="Escape" /> closes it and returns focus to the field. To type a date instead, enter it and press <DocKbd label="Enter" />.

<FileSource src="/framed/DatePicker/DatePickerSingle" />

### Multiple

Set `datePickerType` to `"multiple"` to select several individual, non-contiguous dates from one calendar. Each click toggles that day; `value` holds the dates as a single string, joined with `", "`, formatted with the same `dateFormat` used by other calendar types. Shift-click a day to add the contiguous range between it and the last-clicked day to the selection; disabled dates within that range are skipped. From the keyboard, <DocKbd label="Enter" /> adds or removes the focused day and the calendar stays open for the next one; <DocKbd label="Shift" />+<DocKbd label="Enter" /> adds the range from the last-picked day, as Shift-click does.

<FileSource src="/framed/DatePicker/DatePickerMultiple" />

Selecting many dates never drops any of them from `value` or the `change` event's `selectedDates`; the field just visually truncates the joined string with an ellipsis once it no longer fits. Track `event.detail.selectedDates.length` (as in the example above) and surface it through `helperText` to show a count instead of relying on the truncated text.

### Range

Set `datePickerType` to `"range"` for a start and end date. Provide two DatePickerInput components in order—start, then end—and bind `valueFrom` and `valueTo`. Both fields share one calendar: the user selects a span, and the start and end inputs update together. From the keyboard, <DocKbd label="Enter" /> picks the start, then the end, and focus stays in the calendar between the two.

<FileSource src="/framed/DatePicker/DatePickerRange" />

### Month

Set `datePickerType` to `"month"` to select a month instead of a day. The calendar shows a 12-month grid for the current year; use the year stepper to change years. Pair it with a `dateFormat` that omits the day, such as `"F Y"` (for example, "January 2026").

<FileSource src="/framed/DatePicker/DatePickerMonth" />

#### Custom format

Pass a numeric `dateFormat`, such as `"Y-m"`, along with a matching `placeholder` for a compact "yyyy-mm" input.

<FileSource src="/framed/DatePicker/DatePickerMonthCustomFormat" />

### Quarter

Set `datePickerType` to `"quarter"` to pick a quarter of a year. The value is the quarter's first day in `dateFormat`; the `Q` token prints the quarter number, so `"\\QQ Y"` shows "Q2 2026".

<FileSource src="/framed/DatePicker/DatePickerQuarter" />

### Year

Set `datePickerType` to `"year"` to select a year instead of a day. The calendar shows a decade grid; use the prev/next controls to move between decades. Pair it with a year-only `dateFormat` such as `"Y"` (for example, "2026").

<FileSource src="/framed/DatePicker/DatePickerYear" />

### Week

Set `datePickerType` to `"week"` to select a whole week. Picking any day selects the first day of its week, per the locale, so `value` is that date in `dateFormat`. Pair it with a `displayFormat` that uses the `W` token, such as `"\\W\\e\\e\\k W, Y"`, to show the week number; it is the ISO week of the days the row shows. A `value` set from outside is kept as given. Multiple months (`showMonths`) are not supported.

<FileSource src="/framed/DatePicker/DatePickerWeek" />

### Inline calendar

Set `inline` to `true` to render the calendar permanently below the input instead of in a popup. The input still shows the selected date. The calendar does not dispatch `open` or `close`, ignores `portalMenu`, and stops accepting selection or navigation while the input is read-only or disabled.

<FileSource src="/framed/DatePicker/DatePickerInline" />

## Programmatic control

Drive the calendar from outside the component—set values, select many dates at once, or read the underlying calendar instance.

### Open and close

Use `bind:open` to open or close the calendar from outside the component. It also updates when the user opens or dismisses the calendar. Opening through the prop dispatches `open`, and closing through it dispatches `close` with the `"programmatic"` trigger.

<FileSource src="/framed/DatePicker/DatePickerOpen" />

### Programmatic access

For everything else, use `bind:calendar`: it has `open()`, `close()`, `clear()`, `showMonth(date)`, `focusDate(date)`, `isOpen`, `view` (the month on show), and `selectedDates`. Set dates through `bind:selectedDates` instead.

<FileSource src="/framed/DatePicker/DatePickerCalendarInstance" />

### Multiple

Use `bind:calendar` to select or clear dates from outside the component with `calendar.setDate(dates, true)` and `calendar.clear(true)`. The example below selects 20 or 100 dates at once to exercise the field's truncation and rendering with a large selection.

<FileSource src="/framed/DatePicker/DatePickerMultipleProgrammatic" />

### Range

Use `bind:valueFrom` and `bind:valueTo` to update the range from outside the component, such as preset buttons or filters.

<FileSource src="/framed/DatePicker/DatePickerProgrammatic" />

### Selected dates

Use `bind:selectedDates` to read and set the selection as `Date` objects instead of strings in `dateFormat`. It stays in sync with `value` (or `valueFrom` and `valueTo`) both ways; setting it does not dispatch `change`. At mount, a non-empty `value` takes precedence. It is not supported by the `"simple"` type.

<FileSource src="/framed/DatePicker/DatePickerSelectedDates" />

### Range presets

Build preset range buttons (for example "Last 7 days" or "This month") by setting `valueFrom` and `valueTo` from outside the component, the same way as the programmatic example above.

<FileSource src="/framed/DatePicker/DatePickerRangePresets" />

### Month

Use `bind:value` to update the selected month from outside the component, such as a "previous month" button.

<FileSource src="/framed/DatePicker/DatePickerMonthProgrammatic" />

### Year

Use `bind:value` to select a year from outside the component, or `bind:calendar` to move the displayed decade—such as jumping to the current year or paging forward—without changing the selection.

<FileSource src="/framed/DatePicker/DatePickerYearProgrammatic" />

## Date constraints

Constrain which dates are selectable, for single, range, month, and year calendars.

### Min and max dates

Use `minDate` and `maxDate` to constrain selectable dates. Values may be a Date, or a string in the same format as `dateFormat`.

<FileSource src="/framed/DatePicker/DatePickerMinMax" />

A typed date outside the limits stays in the field, and the error gives the limits: "Enter a date from January 4, 2027 to December 31, 2027". Set `dateLimitsText` to change the text of the error. See [dates that can't be picked](#dates-that-cant-be-picked).

### Disabled dates

Set `disabledDates` to restrict which individual dates are selectable, in addition to or instead of `minDate`/`maxDate`. It accepts an array mixing date strings, `Date` objects, `{ from, to }` range objects, and predicate functions. Disabled days receive `aria-disabled` automatically.

<FileSource src="/framed/DatePicker/DatePickerDisabledDates" />

`disabledDates` is reactive: reassigning the array updates an open calendar, so most rule changes no longer need imperative control. Keep the array reference stable when the rules have not changed. A constant written in the markup is only evaluated once, but an array rebuilt in a `$:` statement, or built from an object that gets reassigned, is a new value each time. Equal dates and ranges are detected and skipped; a predicate function created inline is not, since functions can only be compared by identity, and each new one redraws the calendar. 

### Reasons for disabled dates

Give a rule in `disabledDates` a `reason` to say why its days can't be picked. Use `{ from, to, reason }` for a range, or `{ match, reason }` for one date or a function.

The calendar then has a line below the days with the reason for the day under the pointer or the focus. The arrow keys also reach such a day, and screen readers hear the reason with it. For a typed date, the error gives the reason and the next free day.

<FileSource src="/framed/DatePicker/DatePickerReasons" />

### Enable only specific dates

Set `enabledDates` for the inverse of [disabled dates](#disabled-dates): every date is disabled except those that match. It accepts the same entry types as `disabledDates`, and is reactive the same way.

<FileSource src="/framed/DatePicker/DatePickerEnableDates" />

### Dates that can't be picked

A typed date that is outside the limits or disabled stays in the field, so it can be corrected. The field shows its invalid state and blocks a surrounding form from submitting. `value` is empty, and `selectedDates` doesn't have the date, so neither ever holds a date that you ruled out. In a range the other end stays, and in a list ("multiple") the other days. A pick in the calendar replaces the text.

With "week", any day stands for its week. It can be typed as long as one day of that week can be picked.

| Typed date | Error | Prop |
| :--- | :--- | :--- |
| Before `minDate` or after `maxDate` | Enter a date up to December 31, 2027 | `dateLimitsText` |
| Disabled with a `reason` | Year-end freeze. The next free day is January 4 | `disabledDateText` |
| Disabled without one, or left out of `enabledDates` | This day can't be picked. The next free day is January 4 | `disabledDateText` |

Both props are functions on `DatePicker`. They receive dates in words, in the `locale`. Your own `invalid` and `invalidText` take precedence.

Setting `value` to `""` doesn't remove the text, because `value` is empty already. Call `clear()` on the `calendar` that you bind instead: it empties the field, both of them in a range, and fires no `change`. A native form reset and `reset()` of [createForm](/components/Form) remove the text too.

### Range length

Set `minRangeDays` and `maxRangeDays` on a range picker to limit how many days a range may span, counting both ends. Once the start is picked, days that would make the range too short or too long are disabled until the end is picked. Only picks in the calendar are limited; typed and programmatic ranges are not checked.

<DatePicker datePickerType="range" minRangeDays={2} maxRangeDays={14}>
  <DatePickerInput labelText="Check-in" placeholder="mm/dd/yyyy" />
  <DatePickerInput labelText="Check-out" placeholder="mm/dd/yyyy" />
</DatePicker>

### Load availability for the shown month

The `view` event fires when the calendar is created and whenever it moves to another month, with the first and last dates on show in `event.detail.start` and `event.detail.end`. A jump of a year with <DocKbd label="Shift" />+<DocKbd label="PageUp" /> or <DocKbd label="PageDown" /> fires it once, for the month it lands on. Use it to fetch the dates to block for that range, and pass them to `disabledDates`.

<FileSource src="/framed/DatePicker/DatePickerAvailability" />

### Keep out-of-range initial values

By default, an initial `value` outside of `minDate` and `maxDate` (or matching `disabledDates`) is cleared. Set `keepOutOfRangeValue` to keep it, for example to display legacy data that predates the current bounds.

<FileSource src="/framed/DatePicker/DatePickerAllowInvalidPreload" />

## Calendar options

Every calendar option is a prop: `allowInput`, `closeOnSelect`, `months`, `conjunction`, `monthLabel`, `parseDate` and `formatDate`, `align`, `direction` and `anchor`, `keepOutOfRangeValue`, `keepOpenFor`, `dayDescription`, `dayNote` and `dayClass`, `presets`, `monthSelect`, `weekNumbers`, `firstDayOfWeek`, and `animate`. The example below shows two months side by side.

### Multiple months

The example below sets `months` so two months appear side by side in the calendar. In a window with room for one month, such as a phone, it shows one.

<FileSource src="/framed/DatePicker/DatePickerFlatpickrProps" />

### Day content

Set `dayDescription` to annotate days, such as dates with events. Return a short description for a date, or `undefined`: the text is added to the day's label for screen readers, and the day gets a marker. Set `dayClass` to add your own class to a day instead.

<FileSource src="/framed/DatePicker/DatePickerDayContent" />

### Day notes

Set `dayNote` to give a day a note that everybody can read. The day gets a mark: a circle, or a diamond with `kind: "warning"`. The note shows in a line below the days while the pointer or the focus is on the day, and screen readers hear it with the day. Use the `note` slot to draw the line another way, such as with an icon. Nothing in it can be pressed, since it follows the pointer.

While another month is shown, the line starts with a button that goes back to today.

<FileSource src="/framed/DatePicker/DatePickerDayNote" />

### Shortcuts

Set `presets` for a row of shortcuts below a `"single"` calendar. A `value` that is a function gets `today` each time the calendar opens. A shortcut to a day that can't be picked is disabled.

<FileSource src="/framed/DatePicker/DatePickerPresets" />

### Choose the month

Set `monthSelect` to make the name of the month a button. It opens the twelve months of the year, and the year opens twelve years, so a month years away takes a few presses. <DocKbd label="Escape" /> goes back to the days.

<FileSource src="/framed/DatePicker/DatePickerMonthSelect" />

### Week numbers

Set `weekNumbers` to show a week number column beside the day grid. Weeks are numbered per ISO 8601. The column is only shown with a single month.

<FileSource src="/framed/DatePicker/DatePickerWeekNumbers" />

### Abbreviated month label

Set `monthLabel="short"` to show the abbreviated month name from the active `locale` in the calendar header, such as "Sep" instead of "September".

<FileSource src="/framed/DatePicker/DatePickerShorthandMonth" />

### Enable open animation

By default, the calendar appears instantly with no animation. Set `animate` to slide the calendar in as it opens. It still appears instantly when the system asks for reduced motion.

<FileSource src="/framed/DatePicker/DatePickerEnableAnimation" />

## Calendar interaction

Control how users interact with the open calendar.

### Calendar-only selection

By default, Carbon enables `allowInput` so typed dates work like an editable field. The calendar reads the text on Enter or when the field loses focus. It accepts any separator, a two-digit year, and an ISO date such as 2026-12-24, and writes the date back in `dateFormat`.

Set `allowInput={false}` when you want calendar-only selection: the field still receives the chosen date and remains focusable for accessibility, but users cannot type into it; they must pick a date from the calendar. That reduces invalid or ambiguous typed values when you need strict control.

<FileSource src="/framed/DatePicker/DatePickerAllowInput" />

### Typed dates

People type dates in more ways than one format. With a calendar for days, the field also reads the ones below, and shows the date in its own format on <DocKbd label="Enter" /> or when it's left. The examples are for `m/d/Y` on December 2, 2026.

| Typed | Read as | Why |
| :--- | :--- | :--- |
| `4.11.27`, `4 11 2027`, `04112027` | 04/11/2027 | Any separator, or none between eight digits. The order is the one of `dateFormat` |
| `24.12.2026` | 12/24/2026 | That order gives no date here, so the other one is read |
| `24 dec`, `Dec 24, 2026`, `Thu, Dec 24` | 12/24/2026 | Names of months in the `locale` and in English, from three letters. A weekday is skipped, and not checked |
| `2026-12-24T09:00:00Z`, `2026年12月24日` | 12/24/2026 | The day as written |
| `nov 4` | 11/04/2027 | Without a year, the next such day |

Without a year, `minDate` and `maxDate` count too. When no later day is within them, it's the last one before today, so `nov 4` with a `maxDate` of today is 11/04/2026. In a range, the end is the next such day after the start.

<DatePicker datePickerType="single" readBack="always">
  <DatePickerInput labelText="Start" placeholder="mm/dd/yyyy" />
</DatePicker>

This is for the "single", "range" and "multiple" types. With your own `parseDate`, only that one reads the text.

### Words for dates

Set `parseText` to `naturalDate` to read words such as "tomorrow" and "in 2 weeks". It's an import of its own, so a page without it doesn't load it. Keep `readBack="always"` with it: "next week" and "next friday" mean different days to different people, and the line below the field shows which day it is.

<FileSource src="/framed/DatePicker/DatePickerNaturalDate" />

| Typed | Read as |
| :--- | :--- |
| `today`, `tomorrow`, `yesterday` | That day |
| `in 2 weeks`, `3 days ago`, `next month`, `last year` | That many days, weeks, months or years from today. A month after January 31 is the last day of February |
| `friday`, `fri` | The next one after today |
| `next friday` | Friday of next week. In English only, like `day after tomorrow`, `day before yesterday`, `in two weeks` and `end of month` |

The words are the ones `Intl` has for the `locale`, such as "übermorgen" and "vor 3 Tagen" for `"de"`, and the English ones work in every language. A word for two days, such as the Hindi "कल" for both tomorrow and yesterday, isn't read. A `locale` object names no language, so it reads English only.

`parseText` is a function, so it can also be your own, for example for the names of your quarters. It receives the text and `{ today, locale, dateFormat, firstDayOfWeek }`, and returns a `Date`, or `undefined` for text that isn't one. It's asked last, for typed text only, and `minDate`, `maxDate` and `disabledDates` still count.

### Handle invalid dates

Typed text that isn't a date, such as "soon" or 45/13/2026, stays in the field. The field shows its invalid state with an example of the format, and blocks a surrounding form from submitting. `value` then has the text as typed, and `selectedDates` is empty. Set `patternInvalidText` on `DatePickerInput` to change the message, and `noSuchDayText` for a day that doesn't exist, such as 02/30/2027.

Listen for `on:error` to show your own error instead. The `error` event fires before the following `change`, and that `change` has an empty `selectedDates`, so only clear the error once a `change` reports a real selection.

<FileSource src="/framed/DatePicker/DatePickerErrorHandler" />

### Keep open on select

By default, the calendar closes when a date is selected. Set `closeOnSelect={false}` to keep it open.

<FileSource src="/framed/DatePicker/DatePickerCloseOnSelect" />

### Keep open for outside controls

By default, clicking anywhere outside the calendar closes it. Pass the elements that should not dismiss it as `keepOpenFor`, such as a preset button that updates the open calendar through `bind:selectedDates`.

<FileSource src="/framed/DatePicker/DatePickerIgnoredFocusElements" />

### Position relative to another element

When `portalMenu` is enabled, set `anchor` to position the calendar against an element other than the input, and `align` (`"start"`, `"center"`, `"end"`; `"start"` is the right edge in a right-to-left layout) and `direction` (`"auto"`, `"bottom"`, `"top"`) to place it. They have no effect while the calendar opens in place, where it is placed below the input by CSS.

<FileSource src="/framed/DatePicker/DatePickerPositionElement" />

## Defaults

Preselect a date or starting month without controlling `value`.

### Default date

Set `selectedDates` to preselect dates as `Date` objects when `value` is empty; the formatted result is written back to `value`. A non-empty `value` takes precedence.

<FileSource src="/framed/DatePicker/DatePickerDefaultDate" />

### Initial month

Set `initialMonth` to open the calendar on a specific month and year when there is no selection, such as a conference several months out. Unlike `defaultDate`, it never selects a date.

<FileSource src="/framed/DatePicker/DatePickerInitialMonth" />

## Formatting

Customize the date format and locale.

### Date format

Use the `dateFormat` prop to customize the date format (default: `"m/d/Y"`). The input pattern attribute is automatically derived to match, ensuring native form validation works correctly.

<FileSource src="/framed/DatePicker/DatePickerCustomFormat" />

### Human-readable display format

Set `displayFormat` to show a friendly date in the input while `value` and the submitted form field keep the machine format from `dateFormat`. It uses the same tokens as `dateFormat` and can change at any time. It is not supported with the range date picker type.

<FileSource src="/framed/DatePicker/DatePickerAltInput" />

### Custom parsing and formatting

Set `formatDate` and `parseDate` when `dateFormat` tokens are not expressive enough, for example to format with `Intl.DateTimeFormat`. Always set both: the calendar re-parses the input text it wrote.

<FileSource src="/framed/DatePicker/DatePickerParseFormat" />

### Multiple date separator

With `datePickerType="multiple"`, dates in `value` are joined with `", "` by default. Set `conjunction` to use a different separator; the same separator is used to parse typed input. It has no effect on other types.

<FileSource src="/framed/DatePicker/DatePickerConjunction" />

### Locale

The `locale` prop accepts either a [BCP 47 language tag](https://en.wikipedia.org/wiki/IETF_language_tag) (for example `"de"` or `"ar-EG"`), or a partial locale object merged over the English defaults. A tag drives month and weekday names through `Intl`, and the first day of the week from the same [CLDR](https://cldr.unicode.org/) data. It defaults to `"en"`, which renders Carbon-spec single-letter weekday abbreviations (S, M, T, W, Th, F, S). Other tags use one-letter weekdays when those tell the days apart (日 月 火 for Japanese), and short names otherwise (So Mo Di for German).

To customize the weekday labels (for example, to use `Sun, Mon, Tue, ...` shorthands), pass a locale object. It may set `weekdays`, `months`, `firstDayOfWeek`, `rangeSeparator`, `weekAbbreviation`, and `yearAriaLabel`. A flatpickr locale module, such as `German` from `flatpickr/dist/l10n/de`, has this shape and can be passed as is.

The calendar's own labels are props: `calendarLabelText` names the calendar ("Choose a date"), and `previousLabelText` and `nextLabelText` name the arrows ("Previous month", "Next month"). Set them to translate the calendar for screen readers.

<FileSource src="/framed/DatePicker/DatePickerLocale" />

### Order of the date

The names of the months and the start of the week follow the `locale`, from the prop or from [setLocaleContext](/internationalization#set-the-locale-once). The order of the date doesn't: `dateFormat` stays `"m/d/Y"`, because `value` is written in it. Set the order yourself:

| `datePickerType` | Set | Effect |
| :--- | :--- | :--- |
| `"single"`, `"multiple"`, `"week"` | `displayFormat="d.m.Y"` | The field shows 24.12.2026, and `value` stays in `dateFormat` |
| `"simple"`, `"range"` | `dateFormat="d.m.Y"` | The field and `value` both use the new order |

### First day of the week

The week starts on the locale's first day: Sunday for `"en"`, Monday for `"de"`. Set `firstDayOfWeek` from 0 (Sunday) to 6 (Saturday) to start it elsewhere without changing the locale.

<DatePicker datePickerType="single" firstDayOfWeek={1}>
  <DatePickerInput labelText="Shift start" placeholder="mm/dd/yyyy" />
</DatePicker>

### Non-English locale

Pass any language tag; no locale module needs to be imported. The example below uses German (`de`).

<FileSource src="/framed/DatePicker/DatePickerNonEnglishLocale" />

### Locale with year-first order

For locales where `Intl.DateTimeFormat` orders the year before the month (for example Japanese), the calendar header automatically reorders to match—"2000年1月" instead of "January 2000".

<FileSource src="/framed/DatePicker/DatePickerYearFirstLocale" />

### Right-to-left

In a right-to-left layout, the calendar runs from the right: the week starts at the right edge, and the previous month arrow sits on the right. <DocKbd label="ArrowLeft" /> moves to the next day and <DocKbd label="ArrowRight" /> to the previous one. The calendar icon, the clear button, and the invalid and warning icons sit at the field's left end. A right-to-left locale such as `"ar"` names the months and weekdays and starts the week on Saturday. See [LayoutDirection](/components/LayoutDirection).

<FileSource src="/framed/DatePicker/DatePickerRightToLeft" />

## Portal

A calendar that a container would cut off, such as a box with `overflow: hidden`, a scroll area or a [DataTable](/components/DataTable), opens in a portal for that open. Inside a [Modal](/components/Modal), the calendar always opens in a portal.

Set `portalMenu` to `true` to always render the calendar in a floating portal, which also escapes z-index stacking contexts, or to `false` to keep it in place. A portalled calendar leaves its container in the DOM, so CSS that targets the calendar as a descendant of the container does not match it.

<FileSource src="/framed/DatePicker/DatePickerModal" />

### Native dialog

When the date picker is inside a [Dialog](/components/Dialog) opened as a modal, portalMenu mounts the calendar into that dialog so it appears above the modal backdrop. The calendar uses `position: fixed` with viewport coordinates.

<FileSource src="/framed/DatePicker/DatePickerDialog" />

### Native popover

When the date picker is inside an open element with a [popover](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover) attribute (see the [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)), portalMenu mounts the calendar into that ancestor so it stays in the popover top layer.

<FileSource src="/framed/DatePicker/DatePickerPopover" />

## Events

Listen for calendar interactions.

### Change

Listen for `on:change` to respond to value updates. For the `"simple"` date picker type (no calendar), `event.detail` is the input's string value. For calendar types (`"single"`, `"range"`, `"month"`, `"year"`), `event.detail` is an object with `selectedDates` (an array of `Date`) and `dateStr` (a string, or `{ from, to }` for `"range"`).

<DatePicker datePickerType="single" on:change={(e) => console.log(e.detail)}>
  <DatePickerInput labelText="Invoice due date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Close

Listen for `on:close` to know when the calendar closes and why. This event is only dispatched for calendar types (not `"simple"`). `event.detail.trigger` is `"escape-key"`, `"outside-click"`, `"select"`, or `"programmatic"` (closed through `bind:open`); the detail also includes `selectedDates` and `dateStr`.

<DatePicker datePickerType="single" on:close={(e) => console.log(e.detail.trigger)}>
  <DatePickerInput labelText="Maintenance window date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Error

Listen for `on:error` to catch a date the calendar could not parse. `event.detail.error` is an `Error` and `event.detail.value` is the raw text that failed to parse.

<DatePicker datePickerType="single" on:error={(e) => console.log(e.detail.error.message)}>
  <DatePickerInput labelText="Renewal date" placeholder="mm/dd/yyyy" />
</DatePicker>

## Helper text

Add helper text to provide additional context or formatting instructions.

<DatePicker>
  <DatePickerInput labelText="Contract start date" helperText="Example: 01/12/2026" placeholder="mm/dd/yyyy" />
</DatePicker>

### Ambiguous dates

A typed date whose day and month could be read either way, such as 04/11/2026, shows in words below the field once the user presses <DocKbd label="Enter" /> or leaves it: "November 4, 2026" with `dateFormat="d/m/Y"`. The words follow `locale`, sit after any helper text, and join the field's description for screen readers. Typing again hides them until the next commit. Type 04/11/2026 below and press <DocKbd label="Tab" />.

<DatePicker datePickerType="single" dateFormat="d/m/Y">
  <DatePickerInput labelText="Arrival date" helperText="Day, month, year" placeholder="dd/mm/yyyy" />
</DatePicker>

| The words stay off when | Why |
| :--- | :--- |
| The format spells the month (`"d M Y"`) or starts with the year (`"Y-m-d"`) | The format settles which number is the day |
| The day is over 12, or equals the month | Swapping them gives no other date |
| The swapped date is outside `minDate` and `maxDate`, or disabled | The calendar could not pick it |
| The type is "multiple", "week", "month", "quarter" or "year", or `displayFormat` is set | The field holds several dates, a week, a month, or text in another format |
| The picker is fluid | Fluid fields have no helper text |
| Invalid or warning text shows | That text takes the helper's place |

Set `readBack` to `"none"` to turn the words off. Set `readBackText` to write them yourself; it receives the date and `locale`. For every date in words, see [weekday and distance](#weekday-and-distance).

<DatePicker datePickerType="single" dateFormat="d/m/Y" readBack="none">
  <DatePickerInput labelText="Departure date" placeholder="dd/mm/yyyy" />
</DatePicker>

## Weekday and distance

Digits don't say the weekday, which is how people check a date. Set `readBack` to `"always"` to say it with the distance from today, such as "Monday, in 12 days". The line takes the helper text's place once a date is set, and an error takes the place of both. It changes when the field is left, on <DocKbd label="Enter" />, or after a press in the calendar.

A typed date with two readings offers the other one. In this example, type 04/11/2027.

<DatePicker datePickerType="single" readBack="always">
  <DatePickerInput labelText="Start" helperText="The first day the rule is on" placeholder="mm/dd/yyyy" />
</DatePicker>

Days are counted by the calendar, up to 30, then months, then years. Leave the line off for a date where the distance says nothing, such as a date of birth.

In a range, each field has its own line. With `fluid`, the line is beside the label, without the offer, and it only shows in a field at least 14rem wide.

<FileSource src="/framed/DatePicker/DatePickerReadBackFluid" />

The weekday and the distance follow `locale`. A `locale` object has no words for the distance, so it gives only the weekday. Set `otherReadingText` to translate the question: it receives the date, which is the part to press. Set `readBackText` to replace the first part.

## Select on focus

Set `selectTextOnFocus` on `DatePickerInput` to select the full value when the field receives focus.

<DatePicker value="01/12/2026">
  <DatePickerInput selectTextOnFocus labelText="Contract start date" placeholder="mm/dd/yyyy" />
</DatePicker>

## Clearable

Set `clearable` to `true` on DatePicker to show a clear button while the field has a value. It takes the calendar icon's place, empties the date, dispatches `change` and then `clear`, and returns focus to the field. In a range picker, one button on the end input clears both dates. It is hidden while the input is read-only or disabled.

<FileSource src="/framed/DatePicker/DatePickerClearable" />

## Hidden label

Hide the label visually by setting `hideLabel` to `true`. The label remains available to screen readers.

<DatePicker>
  <DatePickerInput hideLabel labelText="Report date" placeholder="mm/dd/yyyy" />
</DatePicker>

## AI label

Put an `AILabel` in the `decorator` slot to mark the value as AI-generated. The field shows the AI gradient. See [AI label](/components/AILabel#fields) for the revert flow.

<DatePicker datePickerType="single">
  <DatePickerInput labelText="Renewal date" placeholder="mm/dd/yyyy">
    <AILabel slot="decorator">
      <p>Estimated from your current usage trend.</p>
    </AILabel>
  </DatePickerInput>
</DatePicker>

## On a layer

Place the component in a [`Layer`](/components/Layer) to put it on the next surface, so it contrasts with the surface below. `Layer` replaces the v10 `light` prop.

<Layer withBackground>
  <Box padding={5}>
    <DatePicker>
      <DatePickerInput labelText="Onboarding date" placeholder="mm/dd/yyyy" />
    </DatePicker>
  </Box>
</Layer>

## Fluid

Set `fluid` to `true` on DatePicker to use the fluid variant, which embeds the
label inside the field. Fluid date pickers can be used standalone or inside
[FluidForm](/components/FluidForm), where the fluid variant is applied
automatically.

Standalone fluid date pickers default to `288px` wide so the field matches the
calendar menu. Inside a fluid form they stretch to `100%` of the column. Override
the width with `style` or `class` when you need a different size (for example
`style="width: 50%"`).

<DatePicker fluid datePickerType="single">
  <DatePickerInput labelText="Subscription renewal date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Simple

The fluid variant also supports the default `"simple"` date picker type.

<DatePicker fluid>
  <DatePickerInput labelText="License expiration date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Range

The range date picker renders both inputs inside a single fluid field.

<DatePicker fluid datePickerType="range">
  <DatePickerInput labelText="Report period start" placeholder="mm/dd/yyyy" />
  <DatePickerInput labelText="Report period end" placeholder="mm/dd/yyyy" />
</DatePicker>

### Month

The fluid variant also supports the `"month"` date picker type.

<DatePicker fluid datePickerType="month" dateFormat="F Y">
  <DatePickerInput labelText="Billing month" placeholder="Month Year" />
</DatePicker>

### Year

The fluid variant also supports the `"year"` date picker type.

<DatePicker fluid datePickerType="year" dateFormat="Y">
  <DatePickerInput labelText="Fiscal year" placeholder="yyyy" />
</DatePicker>

### Custom label

Use the `labelChildren` slot to render custom label content, such as a tooltip
icon.

<DatePicker fluid datePickerType="single">
  <DatePickerInput placeholder="mm/dd/yyyy">
    <svelte:fragment slot="labelChildren">
      License expiration date
      <TooltipIcon tooltipText="Use the format mm/dd/yyyy." icon={Information} />
    </svelte:fragment>
  </DatePickerInput>
</DatePicker>

### Invalid

Fluid date pickers display the error message inside the field boundary. Long
messages wrap to multiple lines.

<DatePicker fluid datePickerType="single">
  <DatePickerInput invalid invalidText="The provided date is not valid. Enter a date in the mm/dd/yyyy format that falls within the allowed range." labelText="License expiration date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Warning

<DatePicker fluid datePickerType="single">
  <DatePickerInput warn warnText="This date will not be stored" labelText="Invoice due date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Disabled

Invalid and warning states are not displayed while the input is disabled.

<DatePicker fluid datePickerType="single" value="01/15/2024">
  <DatePickerInput disabled invalid invalidText="The provided date is not valid" labelText="Contract start date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Read-only

Invalid and warning states are not displayed while the input is read-only.

<DatePicker fluid datePickerType="single" value="03/01/2024">
  <DatePickerInput readonly warn warnText="This date will not be stored" labelText="Onboarding date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Skeleton

Display a loading skeleton for the fluid date picker variant. Set `range` to `true` to mimic the range variant.

<FluidDatePickerSkeleton />

### Skeleton (range)

<FluidDatePickerSkeleton range />

## Sizes

Set `size` on DatePickerInput. The default is `md`.

### Short

Set `short` to `true` on DatePicker for a narrower field, sized for a short format such as month and year. A full date like `mm/dd/yyyy` doesn't fit and is cut off. It only changes the field width for the default `"simple"` date picker type.

<DatePicker short dateFormat="m/y">
  <DatePickerInput labelText="Card expiration" placeholder="mm/yy" />
</DatePicker>

### Full width

Set `fullWidth` to `true` to fill the parent instead of the fixed field width, for example in a grid column or beside other full-width fields. A range splits the width between its two inputs.

<DatePicker fullWidth datePickerType="single">
  <DatePickerInput labelText="Invoice due date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Full width (range)

<DatePicker fullWidth datePickerType="range">
  <DatePickerInput labelText="Rental pick-up" placeholder="mm/dd/yyyy" />
  <DatePickerInput labelText="Rental return" placeholder="mm/dd/yyyy" />
</DatePicker>

### Extra-large

Set `size` to `"xl"` on DatePickerInput for a more prominent input.

<DatePicker datePickerType="single">
  <DatePickerInput size="xl" labelText="License expiration date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Extra-large (range)

<DatePicker datePickerType="range">
  <DatePickerInput size="xl" labelText="Report period start" placeholder="mm/dd/yyyy" />
  <DatePickerInput size="xl" labelText="Report period end" placeholder="mm/dd/yyyy" />
</DatePicker>

### Small

Set `size` to `"sm"` on DatePickerInput for a compact input.

<DatePicker datePickerType="single">
  <DatePickerInput size="sm" labelText="Invoice due date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Small (range)

<DatePicker datePickerType="range">
  <DatePickerInput size="sm" labelText="Report period start" placeholder="mm/dd/yyyy" />
  <DatePickerInput size="sm" labelText="Report period end" placeholder="mm/dd/yyyy" />
</DatePicker>

### Extra-small

Set `size` to `"xs"` on DatePickerInput for dense layouts.

<DatePicker datePickerType="single">
  <DatePickerInput size="xs" labelText="Invoice due date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Extra-small (range)

<DatePicker datePickerType="range">
  <DatePickerInput size="xs" labelText="Report period start" placeholder="mm/dd/yyyy" />
  <DatePickerInput size="xs" labelText="Report period end" placeholder="mm/dd/yyyy" />
</DatePicker>

## States

Reflect validation and interaction states.

### Invalid

Show an invalid state when the input value is not valid.

<DatePicker>
  <DatePickerInput invalid invalidText="Invalid date" labelText="License expiration date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Required and format errors

Set `required` to keep a surrounding form from submitting while the date is empty. Text that isn't a date also blocks submission. Either way, the field shows its invalid state instead of the browser's error bubble, and the first such field takes focus. The state clears once the input changes or the form resets.

Set `requiredInvalidText`, `patternInvalidText` and `noSuchDayText` to change the messages, which default to "Enter a date", an example of the format, such as "Enter a date like 12/24/2026", and "This day doesn't exist". Your own `invalid` and `invalidText` take precedence.

<FileSource src="/framed/DatePicker/DatePickerRequired" />

### Warning

Show a warning state to indicate potential issues with the input.

<DatePicker>
  <DatePickerInput warn warnText="This info will not be stored" labelText="Invoice due date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Disabled (simple)

With the default datePickerType (`"simple"`), disabled prevents interaction and styles the field as unavailable.

<DatePicker value="01/15/2024">
  <DatePickerInput disabled labelText="Contract start date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Disabled (single)

Set `disabled` to `true` to block interaction with the single-date picker and calendar.

<DatePicker datePickerType="single" value="01/15/2027">
  <DatePickerInput disabled labelText="License expiration date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Disabled (range)

Apply disabled to each DatePickerInput in a range picker when both fields should be unavailable.

<DatePicker datePickerType="range" valueFrom="01/01/2025" valueTo="01/31/2025">
  <DatePickerInput disabled labelText="Report period start" placeholder="mm/dd/yyyy" />
  <DatePickerInput disabled labelText="Report period end" placeholder="mm/dd/yyyy" />
</DatePicker>

### Read-only (simple)

With the default datePickerType (`"simple"`), readonly shows a fixed value in the text field without a calendar.

<DatePicker value="03/01/2024">
  <DatePickerInput readonly labelText="Onboarding date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Read-only (single)

Set `readonly` to `true` to display a value while preventing edits. Unlike disabled, the input remains focusable and its value is submitted with the form.

<DatePicker datePickerType="single" value="01/15/2024">
  <DatePickerInput readonly labelText="Contract start date" placeholder="mm/dd/yyyy" />
</DatePicker>

### Read-only (range)

The readonly state also works with range pickers.

<DatePicker datePickerType="range" valueFrom="01/01/2025" valueTo="01/31/2025">
  <DatePickerInput readonly labelText="Report period start" placeholder="mm/dd/yyyy" />
  <DatePickerInput readonly labelText="Report period end" placeholder="mm/dd/yyyy" />
</DatePicker>

## Skeleton

Show a loading state with the skeleton component.

<DatePickerSkeleton />

### Sizes

Set `size` to match the field the skeleton stands in for.

<DatePickerSkeleton size="xs" />

### Range

Set `datePickerType` to the type of the picker the skeleton stands in for. `"range"` draws two inputs; `"single"` and the other calendar types draw one full-width input.

<DatePickerSkeleton datePickerType="range" />

### Short

Set `short` to `true` to render a skeleton for the short variant.

<DatePickerSkeleton short />

## Standalone calendar (experimental)

`DateCalendar` is the calendar on its own, rendered by Svelte rather than built by script: it renders on the server, and its `day` slot puts any content in a day. It picks a single date with `bind:value`, takes `minDate`, `maxDate`, `isDateDisabled`, `locale`, `firstDayOfWeek`, and `weekNumbers`, and moves with the arrow keys, Home, End, PageUp, and PageDown. Set `today` when rendering on the server, so the server and the browser mark the same day.

<FileSource src="/framed/DatePicker/DateCalendar" />

### Day content

The `day` slot receives `date`, `selected`, `today`, `disabled`, and `outside` (a day of the next or previous month).

<FileSource src="/framed/DatePicker/DateCalendarDayContent" />

### Notes and reasons

Set `dayNote` to give a day a note, as in [Day notes](#day-notes). Return a string from `isDateDisabled` to say why a day can't be picked. A line below the days shows either one while the pointer or the focus is on the day, and screen readers hear it with the day.

Set `noteLegendText` to say what the mark means. The line shows it while there is no note to show.

<FileSource src="/framed/DatePicker/DateCalendarNotes" />

## Migrating from flatpickr

The calendar used to be [flatpickr](https://flatpickr.js.org/). It is now built in, each flatpickr option it supports is a prop, and its markup uses Carbon's class names.

| Do | Why |
| --- | --- |
| Move each `flatpickrProps` key to its prop: `minDate`, `maxDate`, `allowInput`, `closeOnSelect`, `showMonths` → `months`, `conjunction`, `shorthandCurrentMonth` → `monthLabel="short"`, `positionElement` → `anchor`, `position` → `align` and `direction`, `allowInvalidPreload` → `keepOutOfRangeValue`, `ignoredFocusElements` → `keepOpenFor`, `disable` → `disabledDates`, `enable` → `enabledDates`, `altInput` and `altFormat` → `displayFormat`, `inline` → `inline`, `defaultDate` → `value` or `selectedDates`. | `flatpickrProps` is removed. |
| Replace `onDayCreate` with `dayDescription` or `dayClass`, and the other hooks with the component's events (`on:change`, `on:open`, `on:close`, `on:view`, `on:error`). | flatpickr's hooks are removed. |
| Replace flatpickr's range, monthSelect, and weekSelect plugins with `datePickerType`. | Those modes are built in. Other plugins are not supported. |
| Prefer a language tag such as `locale="de"` to an imported locale module. | Tags need no import; month and weekday names come from the browser's `Intl` data. A locale object still works when you need exact strings, so `locale={German}` behaves as before. |
| Pair the DatePicker with a [TimePicker](/components/TimePicker) to collect a time. | The calendar has no time picker. |
| Use `bind:calendar`'s `open()`, `close()`, `showMonth()`, `focusDate()`, `view`, and `selectedDates`; set dates with `bind:selectedDates`. | `bind:calendar` no longer hands out the engine. |
| Rename flatpickr classes in app CSS and tests (table below). | The calendar's markup uses `bx--date-picker__*` classes, with a modifier for each state. |
| Find the calendar by role in tests: `getByRole("dialog", { name: "Choose a date" })`, then `grid`, `row`, and `gridcell`. | The calendar is a dialog of month grids, not a `role="application"` labelled `calendar-container`. |

| flatpickr class | Carbon class |
| --- | --- |
| `flatpickr-calendar`, with `open`, `inline`, `static` | `bx--date-picker__calendar`, with `--open`, `--inline`, `--static` |
| `flatpickr-prev-month`, `flatpickr-next-month` | `bx--date-picker__nav-button--previous`, `--next` |
| `cur-month`, `cur-year` | `bx--date-picker__month-label`, `bx--date-picker__year-input` |
| `dayContainer` | `bx--date-picker__month-days`, with a `bx--date-picker__week` per row |
| `flatpickr-day`, with `selected`, `today`, `inRange`, `startRange`, `endRange`, `flatpickr-disabled` | `bx--date-picker__day`, with `--selected`, `--today`, `--in-range`, `--range-start`, `--range-end`, `--disabled` |
| `prevMonthDay`, `nextMonthDay` | `bx--date-picker__day--outside-month` |
| `flatpickr-monthSelect-month`, `flatpickr-yearSelect-year` | `bx--date-picker__grid-cell` |

The native mobile date input and the month dropdown are not available.
