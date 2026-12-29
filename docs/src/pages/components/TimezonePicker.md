---
components: ["TimezonePicker"]
description: Timezone pickers choose an IANA time zone from the zones the browser knows, grouped by area and labeled with the current UTC offset.
keywords: ["tz", "gmt", "utc"]
---

<script>
  import { LayoutDirection, Stack, TimezonePicker } from "carbon-components-svelte";
</script>

## Basic

Create a picker with a label. The list, the names and the offsets come from the browser's own `Intl` data. The component ships only which country a zone is in, and about 130 large cities that no zone is named after. Each row shows the city, the zone's name in the UI locale and its current UTC offset. Zones are grouped by area.

The field starts empty. A form that expects an empty field does not gain a value on its own.

Type to search by city, country, offset, abbreviation or name. <DocKbd label="ArrowDown" /> opens the menu, <DocKbd label="Enter" /> picks the highlighted zone and <DocKbd label="Escape" /> closes the menu.

<TimezonePicker labelText="Time zone" />

## Helper text

Add helper text below the field with `helperText`.

<TimezonePicker labelText="Time zone" helperText="Reports and reminders follow this zone" />

## Hidden label

Hide the label visually by setting `hideLabel` to `true`. The label remains available to screen readers.

<TimezonePicker labelText="Time zone" hideLabel />

## Value

### Bind the value

Bind `value` to read or set the zone. It holds the IANA name, such as `"Asia/Tokyo"`, and an empty string when nothing is chosen. The `change` event fires when the user chooses or clears a zone, and carries the label and what the engine knows about the zone: its offset, whether it observes daylight saving time and whether it is in daylight time now.

<FileSource src="/framed/TimezonePicker/TimezoneBinding" />

### Detect

Set `detect` to `true` to fill an empty field with the browser's time zone once the page has loaded. The server never renders it, so the server's zone cannot leak into the page, and no `change` event fires for it. Setting `value` yourself keeps your value.

<TimezonePicker labelText="Your time zone" detect />

### Restrict the list

Pass `values` to list only some zones, in your order. Zones the browser rejects are dropped. The same list is what the picker offers in a browser without `Intl.supportedValuesOf`, where the default holds only UTC and the browser's own zone.

<TimezonePicker labelText="Support region" values={["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Singapore", "Australia/Sydney"]} />

### Aliases

Browsers spell some zones differently. Chromium lists `"Asia/Calcutta"` where Firefox and Safari list `"Asia/Kolkata"`. The picker selects the right zone for either, and the row shows the current city name, Kolkata. `value` keeps the spelling it was given until the user chooses another.

<TimezonePicker labelText="Office" value="Asia/Kolkata" />

## Search

The search matches the start of any word, and ignores case and accents. A city or country that matches as a whole word comes first, so "India" is Kolkata before Indianapolis. Offsets and abbreviations match both seasons, so "PDT" finds Los Angeles in January and "-8" finds it in July.

| Type | Finds |
| :--- | :--- |
| `tokyo` | The city |
| `dallas` | Another large city on the zone's time. The row of Chicago says "Dallas, United States" |
| `germany` | The country, by its name in the UI locale |
| `calcutta` | A renamed city by its old name |
| `+5:30` or `utc+0530` | Zones at that offset, in either season |
| `-8` | Zones at UTC-08:00, which is also where Los Angeles sits in winter |
| `pst` or `cet` | Zones that use the abbreviation. English defines abbreviations for the Americas, Europe, Africa, Australia and India |
| `pacific time` | The zone's name in the UI locale |

When nothing matches, `emptyText` can say what else to try.

<TimezonePicker labelText="Time zone" emptyText="No place with this name. Try a country, or +1" />

## Offset in the field

Set `showOffset` to `true` to keep the offset in view when the menu is closed, such as "Berlin, UTC+1". Each row then has two lines: the city with its country, and the time there with its offset. Both belong to `date`, or to now without it. `value` stays the IANA name.

<TimezonePicker labelText="Time zone" showOffset value="Europe/Berlin" />

## Daylight saving time

Set `date` to show the offsets for another day, such as the day of a meeting. Los Angeles is UTC-08:00 in January and UTC-07:00 in July.

Without `date`, a row reads its offset from the clock when it is drawn, which is when the menu opens. The server reads no clock, so a menu rendered open on the server has no offsets until the page loads.

<Stack gap={5}>
  <TimezonePicker labelText="In January" value="America/Los_Angeles" date={new Date("2026-01-15T12:00:00Z")} />
  <TimezonePicker labelText="In July" value="America/Los_Angeles" date={new Date("2026-07-15T12:00:00Z")} />
</Stack>

## One window in several places

Draw a row for each place to see whether a window falls into its working hours. The text at the end of the row says the same as the drawing, which is hidden from screen readers.

<FileSource src="/framed/TimezonePicker/TimezoneWindow" />

## Area headings

Set `groupText` to change a heading. It receives the IANA area and the default heading.

In languages other than English, set it to name every area. Chrome has no names for continents, and no browser names "Atlantic", "Indian" and "Arctic". Without `groupText`, a list with such an area has no headings and is sorted by city.

<TimezonePicker labelText="Region" values={["America/New_York", "America/Chicago", "Europe/London", "Europe/Berlin"]} groupText={(area, label) => area === "America" ? "North America" : label} />

## Locale

Set `locale` to write the zone names in another language. The city is always the IANA name, which `Intl` has no translation for. The field and the open menu rename when it changes at runtime.

<FileSource src="/framed/TimezonePicker/TimezoneLocale" />

`locale` is never read from the browser, so the server and the first paint of the browser write the same names. To follow the user's language, set it after mount. Where the browser has no data for a locale, the names are in English.

### Right-to-left

Offsets such as "UTC+05:30" are written left to right inside a right-to-left page, so the sign stays in front of the number. Names in Arabic and Hebrew follow the page direction. Set the direction with [LayoutDirection](/components/LayoutDirection).

<LayoutDirection dir="rtl">
  <TimezonePicker labelText="المنطقة الزمنية" locale="ar" value="Asia/Calcutta" />
</LayoutDirection>

## Sizes

Set `size` to control field height. The default is `md`.

### Extra-large

Set `size` to `"xl"` for a more prominent field.

<TimezonePicker size="xl" labelText="Time zone" />

### Small

Set `size` to `"sm"` for a more compact field.

<TimezonePicker size="sm" labelText="Time zone" />

### Extra-small

Set `size` to `"xs"` for the most compact field.

<TimezonePicker size="xs" labelText="Time zone" />

## States

Reflect validation and interaction states.

### Invalid

Indicate an invalid state with an error message by setting `invalid` and providing `invalidText`.

<TimezonePicker labelText="Time zone" invalid invalidText="Choose the zone your on-call schedule runs in." />

### Warning

Indicate a warning state with a message by setting `warn` and providing `warnText`.

<TimezonePicker labelText="Time zone" warn warnText="This zone has no daylight saving time. Shift times won't move in summer." value="Asia/Tokyo" />

### Disabled

Set `disabled` to `true` to prevent user interaction.

<TimezonePicker labelText="Time zone" disabled value="Europe/Paris" />

### Read-only

Display a non-editable value with `readonly`.

<TimezonePicker labelText="Time zone" readonly value="Europe/Paris" />

## Form submission

Set `name` to post the zone with a form. The visible field holds the city, so a hidden input carries the IANA name, and a disabled picker posts nothing.

Set `required` to keep the form from submitting while the field is empty. When a submit is blocked, the field shows its invalid state instead of the browser's error bubble, and the first such field takes focus. The message is "Select an item", and your own `invalid` and `invalidText` take precedence. The state clears once a zone is chosen or the form resets.

<FileSource src="/framed/TimezonePicker/TimezoneForm" />

## Server rendering

The server renders the field with the selected city and no menu, so nothing in the list can differ between the server and the browser. The zone's name and offset exist only in the rows, which are made when the menu opens.

| Do | Why |
| :--- | :--- |
| Leave `locale` set to the page's language | The names are the same on the server and in the browser, so hydration finds nothing to repair |
| Read the browser's zone with `detect` rather than on the server | The server's zone is the server's, not the user's |
| Pass `values` where the browser may be old | `Intl.supportedValuesOf` is missing before Safari 15.4 and Firefox 93 |
| Set `date` when a row should show an offset other than today's, or an offset in the server render | The offset of a zone changes twice a year, and the server reads no clock |

## Usage

| Use | When |
| :--- | :--- |
| `TimezonePicker` | The value is an IANA time zone, such as for a schedule or a meeting |
| [CountryPicker](/components/CountryPicker) | The value is a country or territory, such as a billing or shipping address |
| [LanguagePicker](/components/LanguagePicker) | The value is a language, such as the interface or content language |
| [ComboBox](/components/ComboBox) | The list is your own data, such as the regions your service runs in |
| [Select](/components/Select) | A short, fixed list where search adds nothing |
