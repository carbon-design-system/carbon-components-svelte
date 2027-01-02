---
components: ["SaveBar"]
description: A save bar stays at the bottom of a settings page while it has changes, lists them, and saves or discards them.
keywords: ["unsaved changes", "dirty form", "settings", "discard", "sticky footer"]
---

## Default

Pass a form from [createForm](/components/Form#changes), and put the bar last in the `<form>`. It appears with the first change and sticks to the bottom of the window, or of the box that scrolls. Press the number of changes to see each one with its saved and its new value, and to undo it.

`labels` names each field in the list. A field without a label shows its name in the form.

<FileSource src="/framed/SaveBar/SaveBar" />

The bar takes its space in the page even while there is nothing to save, so nothing moves when it appears. It never covers the field that has focus: the page scrolls that field above the bar.

## Values

Texts, numbers, switches and lists of texts are written for you, in `locale`. Set `formatValue` for the rest, such as a unit or the text of an option:

| It returns | The list shows |
| --- | --- |
| A text | That text |
| `undefined` | The default text |
| `null` | Only the name of the field and Undo |

Return `null` for a password, a token or anything else nobody should read off the screen. A value with no text of its own, such as a list of objects, shows only its name too.

```svelte
<SaveBar
  {form}
  formatValue={(value, name) => {
    if (name === "keep") return `${value} days`;
    if (name === "password") return null;
  }}
/>
```

## Saving

In a `<form>`, Save submits it and Discard resets it, so your own `on:submit` runs and <DocKbd label="Enter" /> in a field saves too. The bar follows the `status` of the form: both buttons wait while it saves, then "Saved" shows for 6 seconds. When `submit` throws, `failedText` gets the error, and Save becomes "Try again".

Outside the `<form>`, as in the footer of a panel, the buttons call `form.submit()` and `form.reset()`.

<FileSource src="/framed/SaveBar/SaveBarFailed" />

## Discard

Discard doesn't ask first. Cancel the `discard` event to ask, for example when a lot of work would be lost, then call `form.reset()`.

```svelte
<SaveBar
  {form}
  on:discard={(event) => {
    if ($changes.length < 5) return;
    event.preventDefault();
    confirming = true;
  }}
/>
```

To ask before the user leaves the page with changes, use [UnsavedChanges](/components/UnsavedChanges).

## Focus

After Save or Discard, focus goes back to the field it came from. If it came from nowhere, or if the user touched the button and the field would open a keyboard, it goes to the first heading in `main`. Set `returnFocusTo` to choose another element. A user who saves with <DocKbd label="Enter" /> stays in the field.

In the list, Undo moves focus to the Undo of the next change. <DocKbd label="Escape" /> closes the list.

## Other languages

Set `countText`, `saveText`, `discardText`, `undoText` and the other texts, and `locale` for numbers and lists. `undoDescription` gets the label, for languages where it comes first. It has to include `undoText`, so that people who use their voice can press the button.

```svelte
<SaveBar
  {form}
  locale="de"
  countText={(count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "Änderung" : "Änderungen"}`}
  saveText="Speichern"
  savingText="Wird gespeichert"
  savedText="Gespeichert"
  failedText={() => "Nicht gespeichert."}
  retryText="Erneut versuchen"
  discardText="Verwerfen"
  undoText="Zurücksetzen"
  undoDescription={(label) => `${label}: Zurücksetzen`}
  changesLabel="Änderungen"
  onText="An"
  offText="Aus"
  emptyText="leer"
/>
```

## Usage

| Use | When |
| --- | --- |
| SaveBar | A page of settings that is always open for changes. |
| Buttons at the end of the form | A form that is filled in once, such as a new account. |
| No button | Each change takes effect at once, as with a [Toggle](/components/Toggle). |
