---
components: ["SavingStatus"]
description: Saving statuses show whether a form or an editor that saves as you go has saved its changes, with createAutosave to drive them.
---

<script>
  import { SavingStatus, Stack } from "carbon-components-svelte";
</script>

## Basic

Create an autosave with `createAutosave` and call `change` with the value on every edit. The latest value is saved after a pause in typing, and `SavingStatus` shows how it went. Destroy the autosave when the component unmounts, by returning `autosave.destroy` from `onMount`.

<FileSource src="/framed/SavingStatus/SavingStatusForm" />

```svelte
<script>
  import { createAutosave, SavingStatus, TextInput } from "carbon-components-svelte";
  import { onMount } from "svelte";

  let title = "Quarterly report";

  const autosave = createAutosave((value) => api.put("/report", value), {
    initial: title,
  });
  onMount(() => autosave.destroy);

  $: autosave.change(title);
</script>

<SavingStatus {autosave} />
<TextInput labelText="Title" bind:value={title} />
```

Pass `initial`, the value as loaded. An edit equal to the last saved value is no edit, so the reactive `$: autosave.change(title)` does nothing on mount and a change that is typed back leaves the form clean.

## Statuses

The status follows the autosave. Each status has its own icon as well as its color: a check, a cross, three dots and a triangle, so the color never carries the meaning alone. In forced-colors mode the icons take the system text color and the shapes remain.

<Stack gap={5}>
  <SavingStatus status="unsaved" />
  <SavingStatus status="saving" />
  <SavingStatus status="saved" />
  <SavingStatus status="error" error={new Error("The server answered 503.")} />
  <SavingStatus status="offline" />
</Stack>

Screen readers are not told about every keystroke or every save. The messages go to the page's shared live region (see [Announcer](/components/Announcer)), or into the dialog the status is in; the visible text is not live. Set `announce` to `false` to leave screen readers silent, such as on a second status for the same `autosave` in a page header, so the change is heard once.

| Status | Shown | Heard | When |
| --- | --- | --- | --- |
| `idle` | Nothing | Nothing | Nothing has changed or been saved yet. |
| `unsaved` | "Unsaved changes" | Nothing: typing would read out continuously | An edit waits for the pause in typing. |
| `saving` | A spinner and "Saving…" | Nothing: a spinner is a state, not news | A request is in flight, or a failed one will be tried again. |
| `saved` | "Saved", then "Saved 2 min. ago" | "Saved", once typing has settled. A save in the middle of typing is not read | The last save worked and nothing changed since. |
| `error` | "Couldn't save", Retry and details | "Couldn't save", at once: the work is at risk | The tries ran out. It stays until a save works. |
| `offline` | "Offline: changes will save when you reconnect" | The offline text, once | Something is unsaved and the browser is offline. |

### Saved time

Set `savedAt` to when the last save finished, as a `Date` or a timestamp. "Saved" gives way to "Saved 5 minutes ago" once `relativeAfter` has passed, a minute by default, and the exact time shows in a tooltip.

<SavingStatus status="saved" savedAt={Date.now() - 300000} />

### Your own save

Set `status`, `savedAt` and `error` to drive the status from a save of your own, without `createAutosave`. Listen for `retry` to try again when the user activates Retry.

<FileSource src="/framed/SavingStatus/SavingStatusManual" />

## Sizes

Set `size` to `"sm"` for a line of small text in a page header or a toolbar, and `"md"` (the default) at the foot of a form. The row keeps its height in every status, so nothing around it moves when the status changes.

<Stack gap={5}>
  <SavingStatus size="sm" status="saved" />
  <SavingStatus size="md" status="saved" />
</Stack>

## Document title

For a value that is saved when it is committed, such as a rename, call `change` from the commit event. A `debounce` of `0` saves at once.

<FileSource src="/framed/SavingStatus/SavingStatusRename" />

## Translated text

Set `unsavedText`, `savingText`, `savedText`, `errorText`, `offlineText`, `retryText` and `detailsDescription` to translate the statuses. `formatSaved` writes "Saved 2 min. ago" from the time, which `locale` formats.

<SavingStatus
  status="saved"
  savedAt={Date.now() - 300000}
  locale="de"
  savedText="Gespeichert"
  formatSaved={(relative) => "Gespeichert " + relative}
/>

## Timing

| Option | Default | Effect |
| --- | --- | --- |
| `debounce` | `1000` | Quiet time in milliseconds before a save. |
| `maxWait` | `10000` | The longest an edit waits, so typing that never pauses still saves. `0` removes the limit. |
| `retry` | `3` | Tries after a failure. A number, `false`, or `{ count, delay, factor, max, when }`. Each wait is `delay` times `factor` longer, up to `max`. |

One save runs at a time, so they land in order. Edits made during a save are not queued one by one: the next save carries the latest value and the ones in between are dropped. Write the save so that sending the whole value is safe to repeat.

The save function receives the value and a context: `signal` aborts when the autosave is destroyed, so pass it to `fetch`, and `attempt` counts the tries from 1.

The status does not flash. "Saving…" shows only when a save takes longer than `savingDelay` (400 ms) and then stays for 600 ms. "Saved" shows only after it has held for a moment, so a save in the middle of a sentence shows "Unsaved changes" all the way.

### Load another record

Call `reset(value)` after loading a record into the form, such as when the user opens another document. It takes the value as saved, forgets a failure, and ignores a save still in flight. Pass `savedAt` to `createAutosave` to start at "Saved" instead of nothing for a record that has a last-saved time.

```js
async function open(id) {
  const report = await api.get(`/reports/${id}`);
  title = report.title;
  autosave.reset(report.title);
}
```

## Errors

A failure is tried again with backoff, and is not shown as an error while tries remain. When they run out the status is `error`, with a Retry button and, when the error has a `message`, a popover that shows it. Retry tries again at once. So does the next edit, and the error stays until a save works.

Set `retry.when` to give up at once on an error that another try cannot fix, such as a validation failure.

```js
const autosave = createAutosave(save, {
  retry: { count: 3, when: (error) => error.status !== 422 },
});
```

### Error details

Replace the popover content with the `details` slot, which receives `error` and `attempts`.

<SavingStatus status="error" error={new Error("The server answered 503.")} attempts={4}>
  <svelte:fragment slot="details" let:error let:attempts>
    <p>{error instanceof Error ? error.message : "The save failed."} Tried {attempts} times. Your changes are kept in this tab.</p>
  </svelte:fragment>
</SavingStatus>

## Offline

While the browser is offline nothing is sent and the status says so. The save resumes the moment it is back, without waiting out a backoff, and a request that failed because the network went away does not use up a retry.

The autosave follows the browser's `online` and `offline` events. `navigator.onLine` says only whether the device has a network, so a captive portal reads as online and the save fails and retries instead. For a connection check of your own, such as a socket, call `autosave.setOnline(false)` and `autosave.setOnline(true)`, and pass `offline: false` to stop following the browser's events.

## Leaving the page

While a value is unsaved or saving, closing the tab or reloading asks the browser to confirm, with `beforeunload`. The listener exists only while something is unsaved. Set `beforeUnload` to `false` to turn it off.

To save before an in-app navigation, `await autosave.flush()`. It saves now, and resolves `true` when everything is saved and `false` when it could not be.

```js
async function leave() {
  if (await autosave.flush()) goto("/reports");
}
```

## Server rendering

`createAutosave` starts no timer and adds no listener until the first edit, so it is safe to create during server rendering. The component renders the status it is given, says nothing until it mounts, and writes the age after it mounts, so the server HTML and the first client render agree.

## Usage

| Do | Why |
| --- | --- |
| Put it where the eye already is: beside the document title, in the page header, or at the foot of the form. | A status that is far from what is being edited goes unseen. |
| Use `size="sm"` in a page header or a toolbar. | It is one line of 12px text, so it does not push the title around. |
| Leave a Save button out of a form that saves itself. | Two ways to save make people wonder which one counts. Keep one for the actions that really are a choice. |
| Keep a Save button for a form that must be submitted whole, such as a payment. | Autosave suits drafts and settings. A half-saved order is not one. |
| Use [UnsavedChanges](/components/UnsavedChanges) for a form that the user saves. | It asks before the user leaves with edits that were never sent. |
