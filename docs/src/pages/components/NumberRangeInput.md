---
components: ["NumberRangeInput"]
description: Number range inputs take a minimum and a maximum, such as a price filter, a port range or a quota, and check the pair together.
keywords: ["range", "min max", "price filter", "between", "from to"]
---

<script>
  import { Box, FluidForm, NumberRangeInput, Stack } from "carbon-components-svelte";
</script>

## Basic

Set `labelText` to name the pair, such as "Price". It renders as the legend of a fieldset, and each field is named "Minimum Price" and "Maximum Price". The value is `[minimum, maximum]`.

Press <DocKbd label="Tab" /> to move from the minimum field to the maximum field, then to the slider handles when there is a [slider](#slider). <DocKbd label="ArrowUp" /> and <DocKbd label="ArrowDown" /> step the focused field by `step`, and <DocKbd label="Enter" /> commits the field and checks the pair.

<NumberRangeInput labelText="Price" min={0} max={1000} value={[10, 250]} />

## Helper text

Add helper text below both fields with `helperText`.

<NumberRangeInput labelText="Port range" helperText="Ports from 1 to 65535" min={1} max={65535} value={[8000, 8100]} />

## Hidden labels

Hide the legend visually by setting `hideLabel` to `true`, and the "Minimum" and "Maximum" field labels by setting `hideInputLabels` to `true`. Both remain available to screen readers.

<NumberRangeInput labelText="Price" hideInputLabels min={0} max={1000} value={[10, 250]} />

### Custom labels

Set `minLabelText` and `maxLabelText` to change the field labels.

<NumberRangeInput labelText="Price" minLabelText="From" maxLabelText="To" min={0} max={1000} value={[10, 250]} />

## Value

### Open ends

An empty field is an open end, `null`, for "no minimum" or "no maximum". It reads as the placeholder, which defaults to the bound. Set `allowOpen` to `false` to require both ends; an empty end is then an error once the person leaves it or submits the form.

<Stack gap={7}>
  <NumberRangeInput labelText="Price" min={0} max={1000} value={[null, 250]} />
  <NumberRangeInput labelText="Port range" min={1} max={65535} allowOpen={false} value={[8000, null]} />
</Stack>

### Bounds and step

Set `min` and `max` to limit both ends, and `step` for the increment. A value must sit on a step counted from `min`, or from 0 without one.

<NumberRangeInput labelText="Seats" min={5} max={50} step={5} value={[10, 30]} />

### Bind the value

Bind `value` for the range, and `valid` to know whether it can be used. The value follows what is typed, valid or not, so check `valid` before applying it. The `input` and `change` events carry both, as `event.detail.value` and `event.detail.valid`.

<FileSource src="/framed/NumberRangeInput/NumberRangeInputBinding" />

## Validation

Each end is checked against the bounds and the step, then the two are checked against each other. A message waits until the person leaves the field, and goes as soon as they fix it.

| Do | Why |
| --- | --- |
| Show a minimum above the maximum as an error on the field edited last. | The person is looking there and can fix it. Nothing is rewritten, so they never lose what they typed. |
| Check `valid` before running a query on the range. | `value` holds what is typed, including a crossed pair, so the page can show it back. |
| Don't swap the ends, or clamp one to the other, on blur. | A swap hides a typo and changes two fields at once; a clamp throws away a number the person meant. |

Enter a maximum below the minimum, then leave the field.

<NumberRangeInput labelText="Price" value={[100, 50]} />

### Messages

Set `translateWithId` to return the text for each message. It receives the message id and `params`, where `params.limit` is the bound, step or other end, formatted for the `locale`. For `misplacedSeparator`, shown for a number like "0,75" in `en-US` and for pasted text that isn't a number, it is a sample number. Unset, it asks the function an app sets once with `setTranslateContext`, then falls back to English. A function that returns no value for an id keeps the English text.

<FileSource src="/framed/NumberRangeInput/NumberRangeInputMessages" />

## Format

### Currency and unit

Set `locale` and `formatOptions` for a symbol in both fields, the slider and the messages. They take the same options as `NumberInput`.

<Stack gap={7}>
  <NumberRangeInput
    labelText="Price"
    min={0}
    max={1000}
    locale="en-US"
    formatOptions={{ style: "currency", currency: "USD" }}
    value={[10, 250]}
  />
  <NumberRangeInput
    labelText="Memory"
    min={1}
    max={64}
    locale="en-US"
    formatOptions={{ style: "unit", unit: "gigabyte" }}
    value={[2, 8]}
  />
</Stack>

### Locale

Set `locale` to read and write decimals in the locale's own format, so `1.234,5` is 1234.5 in German.

<NumberRangeInput labelText="Gewicht" locale="de-DE" step={0.5} value={[1234.5, 2000]} />

### Pasting a range

Paste `10-250`, `10 – 250`, `10 to 250` or `8000..8100` into either field to fill both. The numbers are read in the field's format, so `1.234,5 – 2.000` works in German, or in that of another locale when they can mean only one number. A single number pastes into the field as usual.

<NumberRangeInput labelText="Port range" min={1} max={65535} />

## Slider

Set `slider` to show a dual-handle slider below the fields. It needs `min` and `max`, and stays in sync with the fields. An open end rests at its bound; moving the other handle keeps it open, and dragging a handle to a bound writes that number.

Press <DocKbd label="ArrowLeft" /> or <DocKbd label="ArrowRight" /> to move a handle by one step, and hold <DocKbd label="Shift" /> for a larger step. Under `dir="rtl"` the keys follow the arrow's direction. <DocKbd label="Home" /> and <DocKbd label="End" /> move a handle to the minimum or maximum bound.

<Box maxWidth="20rem">
  <NumberRangeInput
    labelText="Price"
    slider
    min={0}
    max={1000}
    step={10}
    locale="en-US"
    formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
    value={[null, 400]}
  />
</Box>

## Separator

Set `separator` to the text between the fields, such as `"to"` or `"—"`. It is decoration and is hidden from assistive technology.

<NumberRangeInput labelText="Port range" separator="to" min={1} max={65535} value={[8000, 8100]} />

## Steppers

The steppers are hidden by default, because a range is typed or slid and the numbers need the room. Set `hideSteppers` to `false` to show them.

<NumberRangeInput labelText="Port range" hideSteppers={false} min={1} max={65535} value={[8000, 8100]} />

## Sizes

Set `size` to control field height. The default is `md`. The range inherits the `size` of a parent `Form`.

### Extra-large

Set `size` to `"xl"` for more prominent fields.

<NumberRangeInput size="xl" labelText="Price" value={[10, 250]} />

### Small

Set `size` to `"sm"` for more compact fields.

<NumberRangeInput size="sm" labelText="Price" value={[10, 250]} />

### Extra-small

Set `size` to `"xs"` for the most compact fields.

<NumberRangeInput size="xs" labelText="Price" value={[10, 250]} />

## Narrow containers

The fields sit side by side, and stack when their container is under 14rem wide. A 288px sidebar keeps them side by side.

<Stack gap={7}>
  <Box width="18rem">
    <NumberRangeInput labelText="Price" min={0} max={1000} value={[10, 250]} />
  </Box>
  <Box width="12rem">
    <NumberRangeInput labelText="Price" min={0} max={1000} value={[10, 250]} />
  </Box>
</Stack>

## Fluid

Set `fluid` to `true`, or place the range in a [FluidForm](/components/FluidForm), to make each field a fluid field, divided by a hairline in place of the separator.

<FluidForm>
  <NumberRangeInput labelText="Price" min={0} max={1000} value={[10, 250]} />
</FluidForm>

## States

Reflect validation and interaction states.

### Invalid

Set `invalid` and `invalidText` for a problem the component cannot see, such as a query with no results. Both fields are marked and one message shows under them. A problem with one end shows on that field; see [Validation](#validation).

<NumberRangeInput labelText="Price" value={[10, 20]} invalid invalidText="No listings in this price range." />

### Warning

Indicate a warning state with a message by setting `warn` and providing `warnText`.

<NumberRangeInput labelText="Price" value={[10, 20]} warn warnText="Few listings in this price range." />

### Disabled

Set `disabled` to `true` to prevent user interaction with both fields and the slider.

<NumberRangeInput labelText="Price" disabled value={[10, 250]} />

### Read-only

Display a non-editable range with `readonly`.

<NumberRangeInput labelText="Price" readonly value={[10, 250]} />

## Form submission

Set `minName` for the minimum and `maxName` for the maximum. An open end submits an empty string. Set `form` to the id of a form the range sits outside of.

A form does not submit while `valid` is `false`: a crossed pair, an end outside the bounds or between steps, or an empty end with `allowOpen` set to `false`. Each field with a problem shows its error instead of the browser's error bubble, and the first one takes focus. There is no `required` prop: set `allowOpen` to `false` to require both ends.

With [createForm](/components/Form), spread the `props` of the field on the range. A problem with one end shows on that end, and its link in the [ErrorSummary](/components/ErrorSummary) moves the focus there. Any other `invalidText` shows below both fields.

<FileSource src="/framed/NumberRangeInput/NumberRangeInputForm" />

## Patterns

### Filter panel

A facet for a results page: currency fields over a slider in a 288px sidebar. Only a valid range is applied.

<FileSource src="/framed/NumberRangeInput/NumberRangeInputFilter" />

### Settings

Settings rows with a required range, and a quota with open ends.

<FileSource src="/framed/NumberRangeInput/NumberRangeInputSettings" />

## Usage

| Use | When |
| :--- | :--- |
| `NumberRangeInput` | Either end may be typed exactly or left open, such as a price filter or a port range |
| [Range slider](/components/Slider#range-slider) | An approximate range within fixed bounds is enough, and typing is rare |
| [NumberInput](/components/NumberInput) | The value is one number |
| [DatePicker](/components/DatePicker) | The range is a range of dates |
