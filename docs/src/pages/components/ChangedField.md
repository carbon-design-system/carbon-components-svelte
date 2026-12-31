---
components: ["ChangedField"]
description: A changed field marks a value that isn't saved yet, shows the saved one under it, and lets users undo the change.
keywords: ["unsaved", "dirty field", "modified", "undo", "settings"]
---

## Default

Wrap a field, and set `changed` while its value differs from the saved one. A line marks the field, and `savedText` shows what is saved. On the `undo` event, put the saved value back. Focus then goes to the field.

`savedText` is the value as people read it, such as "90 days" or the text of an option. `labelText` names the button, so that a screen reader says "Undo Keep reports for".

[createForm](/components/Form#changes) knows `changed` and `saved` for each field, and `undo(name)` puts a value back. A [SaveBar](/components/SaveBar) lists all changes of the form.

<FileSource src="/framed/ChangedField/ChangedField" />

## Texts

An empty `savedText` reads "Was empty". Leave it out for a value that nobody should see, such as a password: the field then reads "Changed". Set `readonly` for a field that the user can't change, to leave out the button.

While `invalid` is `true`, the error of the field takes the place of the saved value. A helper text and a warning stay.

<FileSource src="/framed/ChangedField/ChangedFieldTexts" />

## Space

The saved value uses the space below the field, so nothing moves when it appears. Leave at least 24px to the next field, such as `gap={7}` of a [Stack](/components/Stack), and 12px before the field for the line. A [FormRow](/components/Form#fields-side-by-side) has that space, and its fields stay on shared lines. A row grows only when a changed field also has a warning.

Fluid fields touch each other, so there is no space for the saved value. Don't use `ChangedField` in a fluid form.

## Other languages

Set `wasText`, `emptyText`, `changedText`, `undoText` and `undoDescription`. `undoDescription` gets the label, for languages where it comes first. It has to include `undoText`, so that people who use their voice can press the button.

```svelte
<ChangedField
  wasText={(saved) => `Bisher ${saved}`}
  emptyText="leer"
  changedText="Geändert"
  undoText="Zurücksetzen"
  undoDescription={(label) => `${label}: Zurücksetzen`}
/>
```
