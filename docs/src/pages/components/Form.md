---
components: ["Form", "FormGroup", "FormItem", "FormLabel", "FormHelperText", "FormRequirement", "FormRow", "FormSection"]
description: Forms provide a structured way to collect user input, working with controls like checkboxes, radio buttons, and selects.
---

<script>
  import { Form,
    FormGroup,
    Checkbox,
    RadioButtonGroup,
    RadioButton,
    Select,
    SelectItem,
    Stack,
    Button,
    TextInput,
    NumberInput,
    Dropdown,
    DatePicker,
    DatePickerInput,} from "carbon-components-svelte";
</script>

## Basic

Group related controls with `FormGroup`, and give every field a `name` so it
submits. The placeholder option has an empty value and the select is
`required`, so the form asks for a plan before it submits.

<Form on:submit={(e) => e.preventDefault()}>
  <FormGroup legendText="Security settings">
    <Checkbox name="sso" labelText="Enable single sign-on (SSO)" checked />
    <Checkbox name="mfa" labelText="Require multi-factor authentication" />
    <Checkbox name="audit" labelText="Enable audit logging" disabled />
  </FormGroup>
  <Stack gap={7}>
    <RadioButtonGroup legendText="Storage tier" name="tier" selected="standard">
      <RadioButton value="free" labelText="Free (1 GB)" />
      <RadioButton value="standard" labelText="Standard (10 GB)" />
      <RadioButton value="pro" labelText="Pro (128 GB)" disabled />
    </RadioButtonGroup>
    <Select name="plan" labelText="Account plan" required>
      <SelectItem disabled hidden value="" text="Choose a plan" />
      <SelectItem value="free" text="Free" />
      <SelectItem value="starter" text="Starter" />
      <SelectItem value="team" text="Team" />
    </Select>
    <Button type="submit">Submit</Button>
  </Stack>
</Form>

## Required fields

Set `required` on each field that needs a value. When a submit is blocked, every empty field shows its own message at once, and the first one takes focus. A message clears once its field has a value or the form resets.

<FileSource src="/framed/Form/FormRequired" />

## Sizes

Set `size` on `Form` to size every field inside it. Text inputs, number
inputs, selects, dropdowns, date and time pickers, and their skeletons all
inherit it. Buttons take the same height (`xs`, `small` for `sm`, and the
48px default for `xl`), unless inside an `ActionSet`. Menu buttons, combo
buttons, content switchers, overflow menus and toggle button groups match the
fields too. A component's own `size` takes precedence; set `size="md"` to keep
one at 40px.

<Form size="xs" on:submit={(e) => e.preventDefault()}>
  <Stack gap={5}>
    <TextInput name="service" labelText="Service name" value="billing-api" />
    <NumberInput name="replicas" labelText="Replicas" value={3} />
    <Dropdown
      labelText="Region"
      selectedId="us-east-1"
      items={[
        { id: "us-east-1", text: "US East (N. Virginia)" },
        { id: "eu-west-1", text: "EU West (Ireland)" },
      ]}
    />
    <DatePicker datePickerType="single">
      <DatePickerInput labelText="Maintenance window" placeholder="mm/dd/yyyy" />
    </DatePicker>
    <TextInput size="sm" name="owner" labelText="Owner (small)" value="platform-team" />
    <Button type="submit">Deploy</Button>
  </Stack>
</Form>

## Fields side by side

Put short fields that belong together in a `FormRow`, such as a host and its
port. The row has one line for the labels, one for the fields and one for the
messages, so a label that wraps or an error under one field moves no other
field. A checkbox, a toggle or a slider sits level with the fields.

By default each field is a column. Set `columns` to a number for columns of one
width, or to a list: a number is a share of the row, and a string is any CSS
width. A row under 26rem wide has one column, also when it is in a narrow panel
on a wide page.

<FileSource src="/framed/Form/FormRows" />

| Do | Why |
| --- | --- |
| Give each unrelated field its own line | People miss fields in a second column. |
| Wrap a button, or your own control, in a `FormItem` | It then takes the line of the fields. |
| Give a radio group, checkbox group or file uploader its own line | Its label and its options can't share the lines of a one-line field. |

## Sections

Use `FormSection` for the parts of a long form. It sets the space between the
title and the fields, between the fields, and between the sections, and keeps
the fields at a width that is easy to read. Its title names the group for
screen readers.

On a settings page, set `layout="side"` on `Form` to put each title beside its
fields. A section under 52rem wide keeps the title above. Put the buttons in a
section with no title, so they line up with the fields.

<FileSource src="/framed/Form/FormSections" />

### Panel

In a narrow panel of settings beside a page, set `layout="panel"` on `Form`. Each label stands beside its field, and a line divides the sections, so many short fields fit. The panel has its own padding, so it can touch the edges of its container. Under 17.5rem wide, labels go back above their fields.

<FileSource src="/framed/Form/FormPanel" />

These need the whole line, so their label stays above: `Slider`, `DateRangePicker`, `DateTimePicker`, a `DatePicker` with a range, a `TimePicker` with lists, a group of radio buttons or checkboxes, and a `FormRow`. In a panel, a `FormRow` keeps its columns, such as for X and Y.

| Component | Use it for |
| --- | --- |
| `FormSection` | A part of the form with a heading, and the space between its fields |
| [FormGroup](#form-group) | A few controls that answer one question, such as checkboxes, or fields to disable together |

## Form group

Use `FormGroup` to wrap related controls in a `fieldset`, with an optional
`legend` rendered from `legendText`.

### Disabled

Set `disabled` on FormGroup to disable every field inside it, with no
`disabled` on the fields themselves. Each field, list boxes and sliders
included, takes its disabled state and styles from the fieldset, and
disabled controls are left out of the submission. A plain
`<fieldset disabled>` works the same way.

<Form>
  <FormGroup legendText="Account details" disabled>
    <Stack gap={6}>
      <div>
        <Checkbox name="email" labelText="Email notifications" checked />
        <Checkbox name="sms" labelText="SMS notifications" />
      </div>
      <Select name="language" labelText="Preferred language">
        <SelectItem value="en" text="English" />
        <SelectItem value="es" text="Spanish" />
      </Select>
      <Dropdown
        name="team"
        labelText="Team"
        selectedId="design"
        items={[
          { id: "design", text: "Design" },
          { id: "engineering", text: "Engineering" },
        ]}
      />
    </Stack>
  </FormGroup>
</Form>

### No margin

Set `noMargin` to `true` to remove the default bottom margin below a fieldset,
useful when stacking form groups without extra spacing between them.

<Form>
  <FormGroup legendText="Default spacing">
    <Checkbox labelText="Show advanced settings" />
  </FormGroup>
  <FormGroup legendText="No margin" noMargin>
    <Checkbox labelText="Show advanced settings" />
  </FormGroup>
</Form>

### Validation

Set `invalid` to `true` to mark the fieldset invalid via the `data-invalid`
attribute. Set `message` to `true` with `messageText` to render a requirement
below the fieldset's controls; when the group is invalid, the message shows as
an error with a warning icon.

<Form>
  <FormGroup
    legendText="Contact preferences"
    invalid
    message
    messageText="Select at least one contact method"
  >
    <Checkbox name="contact" value="email" labelText="Email" />
    <Checkbox name="contact" value="sms" labelText="SMS" />
  </FormGroup>
</Form>

### Helper text and messages

Place `FormHelperText` and `FormRequirement` directly in a `FormGroup` to
describe the whole group. Their ids derive from the group's `id`, and the
fieldset's `aria-describedby` lists them while they're mounted, so screen
readers read them when focus enters the group. Render `FormRequirement` with
`{#if}` while there is an error. Check a box to clear the error.

<FileSource src="/framed/Form/FormGroupParts" />

## Several objects at once

In a panel for the settings of several objects, set `mixed` on a field whose values differ. `NumberInput`, `TextInput`, `Select`, `Dropdown` and `ComboBox` then show `mixedText` instead of a value. A field that nobody touches changes nothing and submits nothing. Once someone types or chooses a value, the field dispatches its usual event: set the value on all objects.

`NumberInput` can also move each object from its own value. The arrow keys, the steppers and a drag on the label dispatch `adjust` with the step in `by`. Keep the results in range yourself, because `min` and `max` don't limit `by`. `done` is `false` while a drag goes on, so one drag can be one step of undo.

<FileSource src="/framed/Form/FormMixed" />

For a yes or no, use a `Checkbox` with `indeterminate`. A `Toggle` has no state between on and off.

## Custom controls

`FormLabel`, `FormHelperText`, and `FormRequirement` are the label, helper
text, and invalid or warn message that fields like `TextInput` render. Use
them to give a native or third-party control the same look.

### Associate parts with a control

Wrap the parts in a `FormItem` and apply its `control` action to the control.
The label's `for`, the control's `id`, and the ids its `aria-describedby`
lists all derive from `controlId`, so no id is written by hand. Render a
`FormRequirement` only while there is a message: while it's mounted, the
control is described by it, and an invalid message sets `aria-invalid` and
the `invalid` slot prop.

<FileSource src="/framed/Form/FormCustomControl" />

### Non-native controls

A `<label for>` only names native form elements. When the `control` action is
applied to anything else, such as a `div` with `role="combobox"`, it also sets
`aria-labelledby` to the `FormLabel`.

```svelte
<FormItem let:control>
  <FormLabel>Assignee</FormLabel>
  <div
    role="combobox"
    tabindex="0"
    aria-expanded="false"
    aria-controls="assignee-menu"
    use:control
  >
    Choose a person
  </div>
  <FormHelperText>They are notified when assigned</FormHelperText>
</FormItem>
```

### Component controls

An action can't be applied to a component. When the control is a component
that forwards attributes to its focusable element, pass the slot props
instead: `controlId`, `labelId`, `describedBy`, and `invalid`.

```svelte
<FormItem let:controlId let:labelId let:describedBy let:invalid>
  <FormLabel>Assignee</FormLabel>
  <PersonPicker
    id={controlId}
    aria-labelledby={labelId}
    aria-describedby={describedBy}
    aria-invalid={invalid || undefined}
  />
  <FormHelperText>They are notified when assigned</FormHelperText>
</FormItem>
```

### Sizes and fluid forms

Inside a `Form` with `size`, the `size` slot prop holds that size, and inside
a `FluidForm` the `fluid` slot prop is `true`. Use them to style the control
like the fields around it.

```svelte
<Form size="sm">
  <FormItem let:control let:size>
    <FormLabel>Work email</FormLabel>
    <input
      class="bx--text-input"
      class:bx--text-input--sm={size === "sm"}
      class:bx--text-input--xl={size === "xl"}
      use:control
    />
  </FormItem>
</Form>
```

### Without FormItem

Each part also works on its own. Set `for` on the label and `id` on the helper
text or message, then reference them from the control.

```svelte
<FormLabel for="nickname">Nickname</FormLabel>
<input
  id="nickname"
  class="bx--text-input"
  aria-describedby="nickname-helper"
/>
<FormHelperText id="nickname-helper">Shown on your profile</FormHelperText>
```

| Do | Why |
| --- | --- |
| Use `TextInput`, `Select`, and the other fields when they fit | They already pair their label, helper text, and messages with the control. |
| Render `FormRequirement` with `{#if}` instead of hiding it | Only a mounted message describes the control or marks it invalid. |
| Set the control's id through `controlId` on `FormItem` | The `control` action overwrites the control's `id` with `controlId`. |
| Also pass `id={controlId}` to the control when you server render | The `control` action runs only in the browser, so without it the label's `for` matches no id in the server HTML. |
| Style the control from the `invalid` and `warn` slot props | The parts only render text; the control's own invalid styles are up to you. |

## Values, errors and changes

`createForm` keeps the state of a form in one place: its values, the errors that show, and what differs from the saved values. It has no markup of its own, so it works with any field.

`field(name)` returns a store for one field. Bind to its `value` and spread its `props`, which hold `id`, `invalid`, `invalidText` and `required`. Typing in one field does not update the others. Add the `node` action to the form, and `createForm` handles submit, reset and leaving a field.

<FileSource src="/framed/Form/FormStore" />

With the `Form` component, pass the action as `actions={[form.node]}`.

### Rules

| Option | Runs | Returns |
| --- | --- | --- |
| `required` | On an empty field. `false` counts as empty, so a checkbox can be required. | The message itself, or a function of the values that returns it or nothing. |
| `rules` | In the browser, with the value, all the values, and the object the field is in. Also on an empty value. | A message, or an empty string. |
| `checks` | On a server, 400 ms after the last change, once the other rules pass. Not for the saved value. | A promise of a message. Pass `signal` to `fetch`, to stop a request that is too old. |
| `when` | On each change. While it returns `false`, the field has no rules and isn't submitted. | A boolean. Read it as `$name.visible`, to hide the field. |

A field that refuses its text, such as a `DatePicker` with "soon" in it, a `CidrInput` or a `TimePicker`, blocks the submit with its own message, also without a rule.

Name a field in a group by its path, such as `address.city`. A name can't have a dot of its own.

When a server describes the fields, [SchemaFields](/components/SchemaFields) makes the options and the fields from its JSON Schema.

A component that takes a whole group, such as an address, binds to `$address.value` and sets a new object on each change. `$address.errors` holds the messages in the group: `{ city: "Enter a city." }`. Give each control the id of its path, `{$address.props.id}-city`, so that its error shows when the user leaves it.

### When an error shows

| Moment | Error |
| --- | --- |
| The user types | No new error. One that shows goes as soon as the value is right. |
| The user leaves a field with a value | The field's error. An empty field waits for the submit. |
| A server check answers | The answer, until the value changes. When the request fails, nothing: the submit decides. |
| Submit | All errors. Focus goes to the `ErrorSummary` for two or more, else to the field. |

`errorList` holds what the last submit found and is still wrong, in the order of the page. Pass it to [ErrorSummary](/components/ErrorSummary). An error from leaving a field isn't in it, so the summary doesn't appear while the user fills in the form.

### Submit

`submit` gets the values. It can return `{ errors }`, messages by field name, when the server refuses them. Throw when the request fails, and read the error from the `submitError` store.

`status` is `idle`, `sending`, `slow` after 5 seconds, `sent` until the next change, or `failed`. A second press while it sends does nothing. After `sent`, the values that were sent are the saved ones.

Without `submit`, the browser posts a valid form, as the `name` of each control says. Call `form.submit()` to submit from outside the form: it resolves to `true` once the values are saved.

### Changes

`changes` lists each field that differs from its saved value, with `name`, `saved` and `value`. A value typed back is no change. `$name.changed` and `$name.saved` say the same for one field, and `dirty` for the form.

<FileSource src="/framed/Form/FormStoreChanges" />

| Call | Does |
| --- | --- |
| `undo(name)` | Puts one field back to its saved value. |
| `reset()` | Puts all fields back, and clears the errors. Pass values to start over with those. |
| `accept()` | Makes the current values the saved ones, without a submit. |
| `merge(theirs)` | Takes what somebody else saved in the meantime. A field with no change gets the new value, and a key that is a symbol always does. Returns the names that both sides changed, which keep the user's value. |

[SaveBar](/components/SaveBar) lists the changes, and saves or discards them. [ChangedField](/components/ChangedField) marks each changed field and undoes its change.

To ask before the user leaves, report `dirty` to [UnsavedChanges](/components/UnsavedChanges):

```svelte
<form
  use:form.node
  use:trackUnsavedChanges={{ store: unsaved, dirty: $dirty }}
>
```

### Steps

Pass names to `validate` to check one step. It shows only the errors of those fields and what is in them. A form can change its fields from step to step: the values stay.

```svelte
<form
  use:form.node
  on:submit|preventDefault={async () => {
    if (await form.validate(steps[current])) current += 1;
    else form.focusError();
  }}
>
```

Call `preventDefault` in your own submit handler, and `createForm` leaves the submit to you.

### Rows

An array holds rows. Write `*` for the row in the name of a rule, and key the `{#each}` by the ids from `rows(name)`. An error stays with its row when rows move.

```svelte
<script>
  const form = createForm({
    initialValues: { phones: [{ number: "" }] },
    required: { "phones.*.number": "Enter a phone number." },
    submit: save,
  });
  const phones = form.rows("phones");
</script>

{#each $phones as id, index (id)}
  <Phone {form} {index} />
{/each}
<Button on:click={() => form.add("phones", { number: "" })}>Add a phone</Button>
```

Give each row a component of its own, so that it follows its index:

```svelte
<!-- Phone.svelte -->
<script>
  export let form;
  export let index;

  $: number = form.field(`phones.${index}.number`);
</script>

<TextInput
  labelText="Phone {index + 1}"
  bind:value={$number.value}
  {...$number.props}
/>
<Button kind="ghost" on:click={() => form.remove("phones", index)}>Remove</Button>
```

`move(name, from, to)` changes the order.

| Do | Why |
| --- | --- |
| Call `createForm` while a component initializes. | The ids of the fields then match on the server and in the browser. |
| Replace an object or an array, rather than change it in place. | A value that is the same object is no change. |
| Say what to enter: "Enter 1 to 365 days." | "Invalid value" doesn't tell the user how to fix it. |

## Submission

Handle form submission, including preventing the default browser behavior,
reading what the form submits, and resetting it.

### Prevent default behavior

Handle form submission by preventing the default browser behavior. Use
`e.preventDefault()` to stop the native form submission and handle the event
programmatically.

<Form on:submit={e => {
  e.preventDefault();
  console.log("submit", e);
}}>
  <Stack gap={5}>
    <Checkbox name="confirm" labelText="Send email confirmation" checked />
    <Button type="submit">Submit</Button>
  </Stack>
</Form>

### Submitted values

Every control that should reach the server needs a `name`. Submit this
example to see the `FormData` entries the browser would send: a disabled field
is left out, a read-only field is included, an unchecked checkbox is absent,
and a multi-select sends one entry per selected item.

<FileSource src="/framed/Form/FormSubmittedValues" />

What each control submits under its `name`:

| Component | Submitted value |
| --- | --- |
| `TextInput`, `PasswordInput`, `TextArea`, `Search` | The text, or `""` when empty. |
| `NumberInput` | The number as a string (`1234.5`), or `""` when empty, even when `locale` formats the display. |
| `Checkbox`, `Toggle` | `value` (`"on"` by default) while checked; nothing while unchecked. |
| `RadioButtonGroup`, `TileGroup` | The selected option's `value`; nothing when none is selected. |
| `SelectableTileGroup` | One entry per selected tile `value`; read them with `getAll`. |
| `Select` | The selected `SelectItem` value, as a string. |
| `Dropdown` | `selectedId`, as a string; `""` when nothing is selected. |
| `ComboBox` | `selectedId`, as a string; `""` when nothing is selected. Set `inputName` to also submit the text. |
| `MultiSelect` | One entry per selected item `id`; read them with `getAll`. |
| `DatePicker` | Each `DatePickerInput`'s text in `dateFormat`; a range picker's two inputs each take their own `name`. |
| `TimePicker`, `TimePickerSelect` | The time text and each select's value, under their own names. |
| `Slider` | The value as a string; `RangeSlider` uses `name` and `nameUpper`. |
| `PinCodeInput` | The assembled code. |
| `FileUploader` | `File` objects; the form needs `enctype="multipart/form-data"`. See [FileUploader](/components/FileUploader#form-submission). |

Disabled controls submit nothing, like native disabled inputs. Read-only
controls still submit their value.

### Tiles

Tile groups submit like the controls they wrap. A `TileGroup` is a radio
group: set `name` on the group and the checked tile's `value` is sent under
it. A `SelectableTileGroup` is a set of checkboxes that share the group's
`name`, so each selected tile sends its own entry. Give every tile a `value`
(a `SelectableTile` sends `"value"` when it has none).

<FileSource src="/framed/Form/FormTiles" />

On the server, read the radio group with `get` and the selectable group with
`getAll`:

```js
const data = await request.formData();
const plan = data.get("plan"); // "team"
const addons = data.getAll("addons"); // ["backups", "audit"]
```

### Reset

A `<Button type="reset">`, `form.reset()`, or SvelteKit's `enhance` after a
successful action resets the form. The browser restores each field to its
markup default: empty or unchecked when the value was set on the client, and
the server-rendered value when the page came from the server. Every component
then updates its bound value to match what the field shows, without firing
events, so `bind:value`, `bind:checked`, and `bind:selected` stay in step.

Controls that always hold a value keep it through a reset: `Select`,
`Slider`, `RangeSlider`, `NumberInput` (unless `allowEmpty` is set),
`Dropdown`, and `MultiSelect`. A read-only control keeps its value too.

In this example, the name clears, the region stays, and the checkbox
unchecks.

<FileSource src="/framed/Form/FormReset" />

### Reset custom fields

Use the `formReset` action on a field you build yourself to run a callback
after the form that owns it resets. A native reset restores field values
without firing an `input` event, so state derived from the field goes stale
unless the callback clears it.

The callback runs after the browser has restored the field values, so it reads
the reset values. It does not run if a `reset` listener cancels the reset.
Press the reset button to clear the preview along with the field.

<FileSource src="/framed/Form/FormResetAction" />

To warn before a user discards edits, see [UnsavedChanges](/components/UnsavedChanges).

## SvelteKit

Forms work without JavaScript first: a `method="POST"` form posts its fields to
a [form action](https://svelte.dev/docs/kit/form-actions), and `enhance` then
upgrades it to submit in place.

### Form actions

Read the submission with `request.formData()`. Every value arrives as a string
(or a `File`), so convert and validate on the server. Return `fail` with the
submitted values and the errors so the page can show them.

```js
// src/routes/invite/+page.server.js
import { fail } from "@sveltejs/kit";

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const email = String(data.get("email") ?? "").trim();
    const seats = Number(data.get("seats"));
    const teams = data.getAll("teams").map(String);
    const notify = data.has("notify");

    const errors = {};
    if (!email.includes("@")) errors.email = "Enter a valid email address.";
    if (!Number.isInteger(seats) || seats < 1) errors.seats = "Enter at least 1 seat.";

    if (Object.keys(errors).length > 0) {
      return fail(400, { values: { email, seats: data.get("seats") }, errors });
    }

    // Save the invite here.
    return { invited: email };
  },
};
```

In the page, feed the returned values back into the fields and map each error
to `invalid` and `invalidText`:

```svelte
<!-- src/routes/invite/+page.svelte -->
<script>
  import { enhance } from "$app/forms";
  import {
    Button,
    Checkbox,
    Form,
    MultiSelect,
    TextInput,
  } from "carbon-components-svelte";

  export let form;

  $: values = form?.values ?? {};
  $: errors = form?.errors ?? {};
</script>

<Form method="POST" actions={[enhance]}>
  <TextInput
    name="email"
    type="email"
    labelText="Email"
    value={values.email ?? ""}
    invalid={!!errors.email}
    invalidText={errors.email}
  />
  <TextInput
    name="seats"
    type="number"
    labelText="Seats"
    value={values.seats ?? "1"}
    invalid={!!errors.seats}
    invalidText={errors.seats}
  />
  <MultiSelect
    name="teams"
    labelText="Teams"
    items={[
      { id: "design", text: "Design" },
      { id: "eng", text: "Engineering" },
    ]}
  />
  <Checkbox name="notify" labelText="Email me a copy" />
  <Button type="submit">Send invite</Button>
</Form>

{#if form?.invited}
  <p>Invited {form.invited}.</p>
{/if}
```

### SvelteKit enhance

Svelte's `use:` directive cannot target components. Set `actions` to apply
SvelteKit's `enhance` (or any other action) to the underlying form element.

```svelte
<script>
  import { enhance } from "$app/forms";
  import { Form, TextInput, Button } from "carbon-components-svelte";
</script>

<Form method="POST" action="?/save" actions={[enhance]}>
  <TextInput name="name" labelText="Name" />
  <Button type="submit">Save</Button>
</Form>
```

After a successful action, `enhance` resets the form (see [Reset](#reset)).
A failed action leaves the fields as submitted.

Pass a submit callback as a `[action, parameter]` tuple. The submit callback
returns the function that runs after the response; call `update` in it to keep
the default handling, here without resetting the form:

```svelte
<Form
  method="POST"
  action="?/save"
  actions={[[enhance, () => async ({ update }) => update({ reset: false })]]}
>
  <TextInput name="name" labelText="Name" />
  <Button type="submit">Save</Button>
</Form>
```

### Svelte 5 attachments

In Svelte 5, use `{@attach}` instead of `actions`. An attachment goes to the
element that takes a component's rest props, so it works on any component,
including Form, fields and buttons. Wrap an action such as `enhance` with
`fromAction`:

```svelte
<script>
  import { enhance } from "$app/forms";
  import { fromAction } from "svelte/attachments";
  import { Button, Form, TextInput } from "carbon-components-svelte";
</script>

<Form method="POST" action="?/save" {@attach fromAction(enhance)}>
  <TextInput name="name" labelText="Name" />
  <Button type="submit">Save</Button>
</Form>
```

Each component's API table names the element that takes its rest props.

### Pending state

Use the submit callback to track the request and set `loading` on the submit
button while it runs. A loading button can't be activated, so a second submit
cannot send a duplicate request, and unlike a disabled button it keeps focus.
Leave the fields enabled: a disabled field is left out of the submission.

```svelte
<script>
  import { enhance } from "$app/forms";
  import { Button, Form, TextInput } from "carbon-components-svelte";

  let submitting = false;

  const trackSubmit = () => {
    submitting = true;
    return async ({ update }) => {
      await update();
      submitting = false;
    };
  };
</script>

<Form method="POST" actions={[[enhance, trackSubmit]]}>
  <TextInput name="email" labelText="Email" />
  <Button type="submit" loading={submitting} loadingDescription="Saving">
    Save
  </Button>
</Form>
```

### Server-side validation

This example stands in for a form action in the browser. It validates on
submit, shows the errors on the fields while keeping what was typed, and
resets the form after a successful submission, the way `enhance` does. Set
`novalidate` when the server owns validation, so the browser's own bubbles do
not compete with `invalidText`.

<FileSource src="/framed/Form/FormServerValidation" />

### Multiple actions

One form can post to different named actions. Set `formaction` on each submit
button; `Button` passes it to the native `<button>`.

```svelte
<Form method="POST" actions={[enhance]}>
  <TextInput name="title" labelText="Title" />
  <Button type="submit" formaction="?/save">Save</Button>
  <Button kind="danger" type="submit" formaction="?/delete">Delete</Button>
</Form>
```

## Best practices

| Do | Why |
| --- | --- |
| Give every field a `name` | Only named, enabled controls are submitted. Keep ids for labels and tests. |
| Validate on the server | `required`, `type`, `min`, and `max` improve the form in the browser, but they are not a guarantee. |
| Treat every value as a string | Convert numbers with `Number()` and check for `NaN`. Read checkboxes and toggles with `data.has(name)`. |
| Read multi-value fields with `data.getAll(name)` | `MultiSelect` and checkboxes that share a `name` submit one entry per value. |
| Use `readonly`, not `disabled`, for values the server needs | Disabled fields are left out of the submission; read-only fields are included. |
| Return the submitted values with the errors | The user does not retype them, and `invalid` and `invalidText` can mark the field each error belongs to. |
| Set `enctype="multipart/form-data"` with a `FileUploader` | Without it, the browser sends only the file names. |
| Call `event.preventDefault()` in `on:reset` to reset to specific values | A reset restores the markup defaults; prevent it and set the bound values yourself instead. |
| Prefer `method="POST"` plus `enhance` over custom `fetch` code | The form keeps working before JavaScript loads. |
