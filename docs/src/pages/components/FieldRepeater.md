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

## Close entries

Set `collapsible` to let users close each entry to one line, for long lists or entries with many fields. `detailOf` returns what to show after the name while the entry is closed. All entries start closed, except an only one and one with errors. A new entry opens. A `"row"` is short already, so `collapsible` has no effect on it.

The fields of a closed entry stay in the page, so they keep their values and are submitted. The search of the browser finds a text in them, where the browser supports it. Users can also open an entry while the repeater is `disabled`, to read it.

<FileSource src="/framed/FieldRepeater/FieldRepeaterCollapsible" />

`errorCountOf` returns the number of errors in an entry. It shows after the name, and an entry opens when it gets its first error. A link in an [ErrorSummary](/components/ErrorSummary) opens the entry of its field, and so does the submit of `createForm`. With `createForm`, count the names in its `errors`:

```svelte
<FieldRepeater
  collapsible
  errorCountOf={(_, index) =>
    Object.keys($errors).filter((name) => name.startsWith(`people.${index}.`))
      .length}
/>
```

## Limits

At `min` entries none can be removed, and at `max` none can be added. A text says so, which `minText` and `maxText` return.

<FileSource src="/framed/FieldRepeater/FieldRepeaterLimits" />

Set `readonly` for users who may only read the entries: the buttons and these texts are gone. Make the fields `readonly` too. Unlike in a `disabled` one, users can focus and copy the values.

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

Set `itemText`, `addText`, `removeText`, `removedText`, `addedText`, `undoText`, `errorCountText`, `minText` and `maxText`. All but `undoText` are functions.
