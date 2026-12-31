---
components: ["FieldRepeater"]
description: A field repeater holds entries of the same fields, such as contacts or invoice lines, and lets users add and remove them.
keywords: ["add another", "repeatable fields", "dynamic form", "field array"]
---

## Default

Bind `items` to an array, and put the fields of one entry in the default slot. Bind each field to your own array by the slot's `index`. `itemName` says what one entry is, and `nameOf` returns the name of an entry, so its button says "Remove Tomasz Nowak". An entry without a name is called by its number, such as "Person 2".

The app owns `items`. Adding and removing an entry replaces the array, and `createItem` returns the new entry.

<FileSource src="/framed/FieldRepeater/FieldRepeater" />

## Rows

Set `layout` to `"row"` for up to three short fields. They are side by side, with their labels above the first entry only. Screen readers get the labels in every entry. Set `columns` as in [FormRow](/components/Form#fields-side-by-side) to give a field more or less space. In less than 26rem, a row has one column.

<FileSource src="/framed/FieldRepeater/FieldRepeaterRows" />

## Limits

At `min` entries none can be removed, and at `max` none can be added. A text says so, which `minText` and `maxText` return.

<FileSource src="/framed/FieldRepeater/FieldRepeaterLimits" />

## Ask before an entry is removed

A removed entry leaves an "Undo" in its place until the next change or submit, so there is no need to ask first. It is out of `items` at once.

To ask anyway, call `preventDefault()` on the `remove` event, and take the entry out of `items` yourself.

## With createForm

Bind `items` to the field of an array in [createForm](/components/Form#rows). Errors stay with their entry.

```svelte
<script>
  const form = createForm({
    initialValues: { people: [{ name: "Lena Vogt" }] },
    required: { "people.*.name": "Enter a name." },
    submit: save,
  });
  const people = form.field("people");
</script>

<form use:form.node>
  <FieldRepeater
    bind:items={$people.value}
    itemName="person"
    createItem={() => ({ name: "" })}
    let:index
  >
    <Contact {form} {index} />
  </FieldRepeater>
</form>
```

Give the fields of an entry a component of their own, so that they follow its index:

```svelte
<!-- Contact.svelte -->
<script>
  export let form;
  export let index;

  $: name = form.field(`people.${index}.name`);
</script>

<TextInput labelText="Name" bind:value={$name.value} {...$name.props} />
```

## Other languages

Set `itemText`, `addText`, `removeText`, `removedText`, `addedText`, `undoText`, `minText` and `maxText`. All but `undoText` are functions.
