---
components: ["TimeSlotPicker"]
description: A time slot picker shows the days with free times in a calendar, and the times of a day beside it, in the time zone of the reader. Use it to book a meeting or a visit.
keywords: ["booking", "appointment", "availability", "schedule", "meeting", "calendar", "free times", "time zone"]
---

## Default

`slots` has the start of each free time as a `Date`. A `Date` is a moment, not a time on a clock, so the picker writes it in the time zone of the reader, and puts a late time on the day it has there. The reader changes the zone with the button after it.

It opens on the first day with a free time. A day without any is gray, and says why under the pointer or the focus. A mark shows the days with few times left: set `fewSlots` to change how many that are, or to `0` for no marks.

Put the button to go on in the slot `actions`. It stands under the times, at the same place from day to day, and `time` is the chosen time as the list writes it.

<FileSource src="/framed/TimeSlotPicker/TimeSlotPicker" />

Write a booked time for both sides, as the example does. Their days may differ too.

### Load the times of a month

The `view` event fires when the picker is created, and when the calendar shows another month. Load the free times from `start` up to `end`, and set `loading` meanwhile. The range has a day more at each end, so another time zone needs no new times.

`slots` can be those of the last `view` alone. A chosen time stays while the calendar shows another month.

### A time somebody else took

When the chosen time is gone from `slots`, the picker clears it and says that it was just taken. So after a booking that failed, load the times again.

`value` turns `null` as well when the reader picks another day. To let them keep a time they booked before, add it to `slots`.

## Without a time zone to choose

For a visit in person, the times are those of the place. Set `timeZones` to its zone alone, and the button to change it is gone. Say where the place is with `timeZoneText`.

<FileSource src="/framed/TimeSlotPicker/TimeSlotPickerVisit" />

To choose between some zones, such as those of your offices, list them in `timeZones`.

## Render on the server

The server knows neither the zone of the reader nor their day. Without a `timeZone`, it renders the picker as it looks while the times load. Set `timeZone` and `today` to render the times too.

## Which component to use

| To choose | Use |
| :-- | :-- |
| One of the free times of a day | TimeSlotPicker |
| A day | [DatePicker](/components/DatePicker) |
| Any time | [TimePicker](/components/TimePicker) |
| A range of time to look at | [TimeRangePicker](/components/TimeRangePicker) |
