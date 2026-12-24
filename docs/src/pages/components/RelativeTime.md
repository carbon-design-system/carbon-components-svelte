---
components: ["RelativeTime"]
description: RelativeTime formats a date as a human-readable relative string, such as "5 minutes ago" or "in 2 days", with the absolute time shown on hover.
---

<script>
  import { RelativeTime, Stack } from "carbon-components-svelte";

  const now = Date.parse("2026-09-01T12:00:00Z");
</script>

## Basic

Render a `date` relative to the current time.

<RelativeTime date={now - 5 * 60 * 1000} {now} />

## Reference time

Set `now` to a fixed reference instant instead of the live clock, for deterministic output. `date` can be in the past or the future.

<Stack gap={5}>
  <RelativeTime date={now - 5 * 60 * 1000} {now} />
  <RelativeTime date={now + 2 * 24 * 60 * 60 * 1000} {now} />
</Stack>

## Numeric

Set `numeric` to control whether a unit phrase like "yesterday" is preferred over a numeric count.

### Auto

The default `numeric="auto"` renders unit phrases such as "yesterday" when one names the right day, week, month or year. Any other date reads as a count: from a Tuesday, a date eight days ahead is "next week", and one 13 days ahead is "in 2 weeks".

Days are counted from midnight to midnight, so on Wednesday evening, Friday at 1 AM is "in 2 days". Set `timeZone` to choose whose midnight. It defaults to the browser's.

<Stack gap={5}>
  <RelativeTime date={now - 24 * 60 * 60 * 1000} {now} numeric="auto" timeZone="UTC" />
  <RelativeTime date={now + 37 * 60 * 60 * 1000} {now} numeric="auto" timeZone="UTC" />
  <RelativeTime date={now + 8 * 24 * 60 * 60 * 1000} {now} numeric="auto" timeZone="UTC" />
</Stack>

### Always

Set `numeric="always"` to force a numeric count for every unit. It counts the time that is between, not the days on the calendar.

<RelativeTime date={now - 24 * 60 * 60 * 1000} {now} numeric="always" />

## Styles

Set `style` to control the verbosity of the formatted output.

### Long

<RelativeTime date={now - 5 * 60 * 1000} {now} style="long" />

### Short

<RelativeTime date={now - 5 * 60 * 1000} {now} style="short" />

### Narrow

<RelativeTime date={now - 5 * 60 * 1000} {now} style="narrow" />

## Rounding

Set `round` to control how the distance from now rounds in the shown unit. The unit moves up once the rounded count reaches one of the next unit, so 59 minutes 40 seconds reads "in 1 hour", not "in 60 minutes".

Rounding applies to the distance, so a time in the past reads the same count as one the same distance ahead.

### Nearest

The default `round="nearest"` rounds to the closest count: 4 days 13 hours reads "in 5 days". With `numeric="auto"`, days are not rounded but counted on the calendar.

<Stack gap={5}>
  <RelativeTime date={now + (4 * 24 + 13) * 60 * 60 * 1000} {now} numeric="always" />
  <RelativeTime date={now - (4 * 24 + 13) * 60 * 60 * 1000} {now} numeric="always" />
</Stack>

### Floor

Set `round="floor"` to never overstate the distance, as a countdown or deadline wants: 4 days 13 hours reads "in 4 days".

<Stack gap={5}>
  <RelativeTime date={now + (4 * 24 + 13) * 60 * 60 * 1000} {now} round="floor" />
  <RelativeTime date={now - (4 * 24 + 13) * 60 * 60 * 1000} {now} round="floor" />
</Stack>

### Ceil

Set `round="ceil"` to never understate the distance: 4 days 1 hour reads "in 5 days".

<Stack gap={5}>
  <RelativeTime date={now + (4 * 24 + 1) * 60 * 60 * 1000} {now} round="ceil" />
  <RelativeTime date={now - (4 * 24 + 1) * 60 * 60 * 1000} {now} round="ceil" />
</Stack>

## Locale

Set `locale` to format the output for a specific language instead of the runtime default.

<Stack gap={5}>
  <RelativeTime date={now - 5 * 60 * 1000} {now} locale="fr" />
  <RelativeTime date={now - 5 * 60 * 1000} {now} locale="ja" />
</Stack>

## Custom content

Use the default slot with `let:formatted` to render custom content around the formatted string.

<RelativeTime date={now - 5 * 60 * 1000} {now} let:formatted>
  Updated {formatted}
</RelativeTime>

## Absolute time

Hover over the rendered text to see the absolute time, sourced from the `title` attribute. Set `titleFormatOptions` to control its format. The underlying `datetime` attribute always holds the full ISO instant for assistive technology.

<RelativeTime
  date={now - 5 * 60 * 1000}
  {now}
  titleFormatOptions={{ dateStyle: "full", timeStyle: "long" }}
/>

Set `timeZone` to an IANA time zone to format the `title` in that zone instead of the runtime default. Words such as "tomorrow" go by the same zone. A server often runs in UTC while the browser runs in the viewer's zone, so without a fixed value the prerendered text differs from the one the client prints. Pass the same `timeZone` on both sides to keep them identical.

<RelativeTime
  date={now - 5 * 60 * 1000}
  {now}
  locale="en-US"
  timeZone="Asia/Tokyo"
/>

## Chat timestamps

Set `minUnit="minute"` to show the locale's word for the present, such as "now", for any time under a minute instead of counting seconds. Set `absoluteAfter` to a duration in milliseconds to show the clock time once `date` is that far in the past. Set `absoluteFormatOptions` to change its format. The default is the short time, such as "9:00 AM".

<Stack gap={5}>
  <RelativeTime date={now - 20 * 1000} {now} minUnit="minute" absoluteAfter={60 * 60 * 1000} timeZone="UTC" />
  <RelativeTime date={now - 5 * 60 * 1000} {now} minUnit="minute" absoluteAfter={60 * 60 * 1000} timeZone="UTC" />
  <RelativeTime date={now - 3 * 60 * 60 * 1000} {now} minUnit="minute" absoluteAfter={60 * 60 * 1000} timeZone="UTC" />
</Stack>

## Live

Leave `live` at its default of `true` to keep the output refreshing as time passes. The text updates at the moment it changes, such as when "in 2 minutes" becomes "in 1 minute", and every instance on the page shares one timer. The timer pauses while the tab is hidden and catches up as soon as the tab is visible again.

<FileSource src="/framed/RelativeTime/RelativeTimeLive" />
