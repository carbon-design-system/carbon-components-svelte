---
components: ["SchemaFields"]
description: Schema fields draw a form from a JSON Schema that a server sends, such as the settings of a connector or a plugin.
keywords: ["json schema", "schema form", "dynamic form", "generated form", "readSchema"]
---

## When to use it

Use `SchemaFields` when the page can't know its fields, because a server describes them: the settings of a connector, a plugin or a job.

When you know the fields, write them in the page with [createForm](/components/Form#values-errors-and-changes). That is shorter, loads only the fields you use, and its messages can say "Enter a name."

## Default

`readSchema` turns a JSON Schema into `options` for `createForm`, and into `fields`. `SchemaFields` draws the fields and nothing else: the [ErrorSummary](/components/ErrorSummary), the buttons and a [SaveBar](/components/SaveBar) are yours. Put it in a [Form](/components/Form), which lays out the sections.

Send `toData(values)`. It has the names of the schema, and leaves out what is empty and what belongs to another choice.

<FileSource src="/framed/SchemaFields/SchemaFields" />

## What a schema draws

| Schema | Field |
| --- | --- |
| `string` | `TextInput`, and `PasswordInput` for the format `password` |
| `number`, `integer` | `NumberInput` |
| `boolean` | `Checkbox`. With `const: true`, and required, it must be checked. |
| `enum`, or `oneOf` with a `const` and a `title` each | Radio buttons for up to three, else a `Select`. Also a `Select` for an optional one, and in a row. |
| A list with `uniqueItems` and an `enum` | `CheckboxGroup` |
| A list of texts | `TagInput` |
| An object | A `FormSection`, and a `FormGroup` inside one |
| A list of objects | [FieldRepeater](/components/FieldRepeater), as rows for up to three short fields |
| `readOnly` | The same field, read-only. An empty one isn't drawn. In a list, users can't add or remove entries. |
| `const` | Nothing. The value is sent. |

Fields that aren't in an object share a section. The first one has the `title` of the schema.

A `oneOf` at the root, where each choice has a property with its own `const`, draws that property as a choice. The others follow it. A field that is the same in two choices keeps its value.

`$ref` inside the schema and `allOf` work. A field that can be `null` and is required is sent as `null` while it is empty.

## Change a field

`ui` adds what a schema can't say. Name a field as the schema does: `connection.port`, and `tables.*.name` for the field in every row.

| Setting | Does |
| --- | --- |
| `labelText`, `helperText` | Replace the `title` and the `description`. |
| `widget` | `"password"`, `"textarea"`, `"toggle"`, or a name in `widgets`. |
| `props` | More props for the component. |
| `requiredText` and the other texts | The messages of this field. |

`rows` puts fields next to each other: a list of names, or `{ names, columns }` with the `columns` of [FormRow](/components/Form#fields-side-by-side).

```js
readSchema(schema, {
  ui: {
    "connection.key": { widget: "textarea", helperText: "OpenSSH format" },
    tables: { props: { removeText: (name) => `Drop ${name}` } },
  },
  rows: [
    { names: ["connection.host", "connection.port"], columns: [3, 1] },
    ["connection.user", "connection.password"],
  ],
});
```

## Your own component

`widgets` has components by the `widget` of `ui`, or by the `format` of the schema. Each gets `field` and `store`. `store` is what `form.field()` returns.

There is no date field by default, because a `DatePicker` would load with every form. This is one:

```svelte
<!-- ScheduleDate.svelte -->
<script>
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  export let field;
  export let store;
</script>

<DatePicker
  datePickerType="single"
  dateFormat="Y-m-d"
  bind:value={$store.value}
>
  <DatePickerInput
    labelText={field.label}
    helperText={field.helperText}
    {...$store.props}
  />
</DatePicker>
```

<FileSource src="/framed/SchemaFields/SchemaFieldsWidget" />

## What isn't supported

`unsupported` lists the keywords that the form doesn't follow, each with the `name` of its field. Among them are `if` and `then`, a `oneOf` below the root, a `$ref` to itself, and a `pattern` or `format` that JavaScript or `readSchema` doesn't know.

Check it before you show the form. With `required: true` and no field, the form can't send what the schema asks for:

```js
const { fields, unsupported } = readSchema(schema);
const missing = unsupported.filter(({ required }) => required);
```

The form doesn't replace a check on the server.

## Saved data

Pass saved data through `toValues`. Keys that the schema doesn't name stay with their object, and `toData` sends them back.

```js
const { options, toValues } = readSchema(schema);
const form = createForm({ ...options, initialValues: toValues(saved) });
```

Call `toValues` in the component. What it returns holds those keys under a symbol, which `JSON.stringify`, `structuredClone` and the `load` function of SvelteKit drop. Send and store the data, not the values.

To go on with a draft, keep two things: the draft, and the saved data it started from. Then take what somebody else saved in the meantime:

```js
// draft is toData(values) of the form that was left.
form.reset(toValues(draft));
form.accept(toValues(savedThen));
const conflicts = form.merge(toValues(savedNow));
```

`conflicts` has the names that both sides changed.

## Errors from the server

`toErrors` turns the names of the schema into those of the form. Pass the values too when two choices have a field of the same name.

```js
const form = createForm({
  ...options,
  submit: async (values) => {
    const errors = await connect(toData(values));
    return errors && { errors: toErrors(errors, values) };
  },
});
```

`pathOf(name)` returns one name, such as for `form.setValue`. They differ where a name has a dot or a space of its own, which `createForm` can't have.

`labels` has the label of each field, for a `SaveBar`.

## Other languages

Set `optionalText` on `SchemaFields`. The messages are functions in the options of `readSchema`:

| Text | Default |
| --- | --- |
| `requiredText(label)` | Enter a value for Name. |
| `chooseText(label)` | Choose a value for Type. |
| `checkText(label)` | Check Terms. |
| `addText(itemName)` | Add at least one table. |
| `countText(label, min, max)` | Tables must have at least 2. |
| `rangeText(label, min, max)` | Port must be 1 to 65535. |
| `wholeNumberText(label)` | Port must be a whole number. |
| `lengthText(label, min, max)` | Name can have up to 40 characters. |
| `formatText(label, example)` | Enter Host like db1.example.com. |
| `entryFormatText(entry)` | name@ doesn't have the right format. |
| `placeText(label, number, itemName)` | Port in row 2 |

`example` is the first of the `examples` in the schema. `placeText` makes the label for a field in a list.
