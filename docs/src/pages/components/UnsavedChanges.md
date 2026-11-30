---
components: ["UnsavedChangesPrompt"]
description: Track unsaved form changes and ask before the user closes a dialog, navigates in the app or leaves the page.
---

## Basic

Create a store with `createUnsavedChanges()` and report a form to it with the `trackUnsavedChanges` action. The store's `dirty` and `count` are readable stores. Call `markSaved()` after a successful save.

The action compares each control to its own baseline from when the form mounted, not `FormData`, so controls without a `name` count. Typing a change and typing it back reads clean again.

<FileSource src="/framed/UnsavedChanges/UnsavedChanges" />

Pass the action to `Form` and `FluidForm` through `actions`. On a plain `<form>`, use `use:trackUnsavedChanges={{ store }}`.

```svelte
<script>
  import { Form, TextInput, createUnsavedChanges, trackUnsavedChanges } from "carbon-components-svelte";

  const unsaved = createUnsavedChanges();
  const { dirty } = unsaved;
</script>

<Form actions={[[trackUnsavedChanges, { store: unsaved }]]}>
  <TextInput labelText="Service name" />
</Form>
```

### Reset and save

A reset retakes the baseline, so the form reads clean at whatever the reset left in it. `markSaved()` does the same for every form on the store, and also clears sources you set by hand. Submitting does not mark the form clean: a save can fail, and the form should keep asking until it succeeds.

A native submit that no handler cancels navigates the page, so the action keeps the browser's leave prompt quiet for that navigation. A save handler that calls `preventDefault()` is unaffected.

### Explicit

Pass `dirty` to report a flag you compute yourself. The action then mirrors it and does not look at the controls. Use it for controls that have no form element to compare, such as `DataTable` inline edit, `TreeView` checks or a `Dropdown` without a `name`.

<FileSource src="/framed/UnsavedChanges/UnsavedChangesExplicit" />

### Supported controls

| Control | Detected how |
| --- | --- |
| `TextInput`, `TextArea`, `Checkbox`, `Toggle`, `Select`, `RadioButtonGroup` | The native `input` and `change` events. |
| `DatePicker` | The `input` and `change` events the calendar dispatches on its input. |
| `FileUploader`, `FileUploaderDropContainer` | The `change` event of the file input, by file name, size and modified time. |
| `NumberInput` stepper buttons, `Slider` | The input's `value` attribute, which the control keeps in step with its value. |
| `ComboBox` | A sweep of every control after the next click or navigation key. |
| `Dropdown` with a `name`, `MultiSelect` | The hidden inputs they render, compared as a set. |
| `Dropdown` without a `name` | Nothing. It renders no form element; use [Explicit](#explicit). |

## Changed values

Create a change set with `createChangeSet(values)` to know which fields changed, not only that the form did. Its store holds the count, the changed keys, the original values and a patch of only the changed keys. A value set back to its original is no longer a change.

Set `changed` on `TextInput`, `Select` or `Dropdown` to mark a changed field with a tint and a corner mark, and pass the original as display text with `originalText`, such as the option's label rather than its id. Screen readers hear "Changed. Original: …" in the field's description, and the same text shows in a tooltip on hover and focus. Override it with `changedText`.

A [SelectionBar](/components/SelectionBar) with `selectedText` and `clearText` shows the count with Discard and Save. Report the count to the guard with [Explicit](#explicit) `dirty`, and commit the change set from `onSaved`, so `markSaved()` moves both baselines.

<FileSource src="/framed/UnsavedChanges/UnsavedChangesChangeSet" />

| Do | Why |
| --- | --- |
| Save `$changes.patch`. | It holds only the changed fields. |
| Pass `$changes.values` to `autosave.change` for autosave. | The change set marks the fields; autosave keeps its own baseline for saving. |
| Run Discard at once, without a confirm. | It's reversible: the original values are still in the change set until a commit. |

## Guarding

### Dialog close

`Modal`, `ComposedModal` and `SidePanel` dispatch a cancelable `close` event. `closeGuard(close)` returns a handler for it: when the store is dirty it cancels the close, asks, and calls `close()` only if the user discards. Programmatic closes pass through, so closing the dialog from `close()` does not ask again.

A footer Cancel button does not close a `Modal` by itself. Call the same handler without an event from `on:click:button--secondary`.

After a discard, `closeGuard` calls `markSaved()`, so restore the form's values in `close()`. `form.reset()` is not a restore: it sets bound fields to their markup default, which is empty for most of them.

<FileSource src="/framed/UnsavedChanges/UnsavedChangesModal" />

`ComposedModal` and `SidePanel` take the same handler. A `SidePanel` without an overlay is not modal, so it does not move focus on its own.

<FileSource src="/framed/UnsavedChanges/UnsavedChangesSidePanel" />

### In-app navigation

`guard()` resolves `true` when it is safe to leave: the store is clean, or the user agreed to discard. Call it before you change what the user is looking at. `ContentSwitcher`, `Tabs` and `Stepper` change events are not cancelable, so they have already moved when `guard()` answers. Put the selection back when the user declines, as the example does by remounting the switcher.

<FileSource src="/framed/UnsavedChanges/UnsavedChangesGuard" />

### Browser unload

While any source is dirty, the store asks the browser to confirm before it closes or reloads the tab. The browser shows its own text, and only for a page the user has interacted with. The listener exists only while the store is dirty, so a clean page keeps its back and forward cache.

Pass `beforeUnload: false` to `createUnsavedChanges()`, or call `setBeforeUnload(false)` at runtime, to turn the prompt off.

## Prompt

`UnsavedChangesPrompt` is a [ConfirmModal](/components/ConfirmModal) that answers `guard()` and `closeGuard()` in place of `window.confirm`. Mount one per store. It renders nothing until the first request, and resolves each request once: Discard resolves `true`; Keep editing, <DocKbd label="Escape" /> and the close button resolve `false`. Focus starts on Keep editing, so a stray <DocKbd label="Enter" /> does not discard.

Set `title`, `descriptionText`, `confirmText`, `cancelText` and `kind`, the same props as ConfirmModal. `descriptionText` is the body; use the default slot instead for richer content.

```svelte
<UnsavedChangesPrompt
  store={unsaved}
  title="Leave without saving?"
  descriptionText="Edits to this service are not saved."
  confirmText="Leave"
  kind="warning"
/>
```

It opens over an open dialog without closing it.

Without a mounted prompt, `guard()` falls back to `window.confirm`. Set the text it shows with the `confirmText` option of `createUnsavedChanges()`, a string or a function that returns one, so the fallback is translated like the rest of your app. There is no shared store: every form or page creates its own, and passes it to the prompt and the action.

| Do | Why |
| --- | --- |
| Create a store per dialog. | One shared store makes unrelated dialogs prompt each other. |
| Reset the form's values when closing a mounted dialog. | Reopening would show the discarded edits. |
| Call `markSaved()` after loading async data into the form. | Otherwise the load itself is the baseline. |
| Keep Save enabled while the form is dirty. | A disabled Save hides why nothing happens. |

## Routers

`interrupt(cancel, retry)` bridges a router hook. When the store is dirty it calls `cancel()` synchronously, asks, and calls `retry()` if the user discards. Routers commit a navigation as soon as the hook returns, so `await guard()` followed by `cancel()` is too late.

```js
import { beforeNavigate, goto } from "$app/navigation";

beforeNavigate(({ willUnload, cancel, to }) => {
  if (!willUnload && to) unsaved.interrupt(cancel, () => goto(to.url));
});
```

`willUnload` navigations leave the page, which `beforeunload` handles. A second interruption while the prompt is open replaces `retry`, so only the latest destination is followed.

The Navigation API works the same way where `navigate` events are cancelable:

```js
navigation.addEventListener("navigate", (event) => {
  if (!event.cancelable) return;
  unsaved.interrupt(
    () => event.preventDefault(),
    () => navigation.navigate(event.destination.url),
  );
});
```
