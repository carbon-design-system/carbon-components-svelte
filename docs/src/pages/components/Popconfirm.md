---
components: ["Popconfirm"]
description: Popconfirms ask a quick yes or no in a popover next to the control that triggered it, for small actions that don't need a modal.
---

<script>
  import { Box, Button, Popconfirm, Stack } from "carbon-components-svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
</script>

## Basic

Wrap the trigger in a `Popconfirm`. Clicking it opens a popover with the question (`title`) and two buttons. `on:confirm` runs when the user agrees, and the popover closes itself either way.

The first button or link in the default slot is the trigger, and it gets `aria-haspopup="dialog"` and `aria-expanded` for you. Use a focusable element, such as a `Button`, a `Link` or an interactive `Tag`: a plain element opens on a click but can't take keyboard focus.

The popconfirm is a non-modal dialog: the page behind stays reachable by pointer, and it doesn't set `aria-modal`. `title` names it. <DocKbd label="Enter" /> or <DocKbd label="Space" /> on the trigger opens it, and <DocKbd label="Tab" /> and <DocKbd label="Shift" />+<DocKbd label="Tab" /> move between its two buttons and wrap.

<Popconfirm title="Delete this row?" confirmText="Delete">
  <Button kind="danger-ghost" size="small" icon={TrashCan} iconDescription="Delete row" iconOnly />
</Popconfirm>

## Kinds

Set `kind` to match the severity. The default is `"danger"`.

| Kind | Confirm button | Announced as |
| --- | --- | --- |
| `"danger"` | Danger | Alert dialog |
| `"warning"` | Primary, with a warning icon beside the title | Alert dialog |
| `"info"` | Primary | Dialog |

<Stack orientation="horizontal" gap={5}>
  <Popconfirm title="Delete this row?" confirmText="Delete">
    <Button kind="danger" size="small">Danger</Button>
  </Popconfirm>
  <Popconfirm kind="warning" title="Discard this draft?" confirmText="Discard" cancelText="Keep editing">
    <Button kind="tertiary" size="small">Warning</Button>
  </Popconfirm>
  <Popconfirm kind="info" title="Make this public?" confirmText="Publish">
    <Button size="small">Info</Button>
  </Popconfirm>
</Stack>

## Description

Add supporting text under the title with `description`. Use the `descriptionChildren` slot for markup, such as a link to what will be lost. Screen readers read the description after the title.

<Popconfirm title="Remove from this project?" description="They lose access to every environment." confirmText="Remove">
  <Button kind="danger-tertiary" size="small">Remove member</Button>
</Popconfirm>

## Initial focus

Focus moves to the cancel button when a danger or warning popconfirm opens, so a stray <DocKbd label="Enter" /> doesn't confirm. An info popconfirm focuses confirm. Set `initialFocus` to `"cancel"` or `"confirm"` to change either.

<Popconfirm kind="warning" initialFocus="confirm" title="Restart the build?" description="The running build stops." confirmText="Restart">
  <Button kind="tertiary" size="small">Restart build</Button>
</Popconfirm>

## Async confirm

Pass the work as `confirm`, a function that returns a promise. The confirm button shows a loading spinner, and the cancel button, <DocKbd label="Escape" /> and outside clicks are blocked until it settles. On success the popover closes.

For work you track yourself, set `loading` instead, and set `open` to `false` when it's done. Set `loadingDescription` to change what the spinner says to screen readers.

<FileSource src="/framed/Popconfirm/PopconfirmAsync" />

### Failure

When the promise rejects, or `confirm` throws, the popover stays open, shows `errorText` in an alert, and dispatches `confirm:error`. The user can try again or cancel. `errorText` is a string, or a function of the error for a message you choose. The default is a generic one, so an error's own text never reaches the page unless you pass it on.

<FileSource src="/framed/Popconfirm/PopconfirmAsyncError" />

## Placement

Set `direction` to the side of the trigger the popover opens on, and `align` to line it up with the trigger's start, center or end. The defaults are `"bottom"` and `"center"`. The popover flips to the other side when the window or a scroll area leaves no room. `start` and `end` name inline sides, so they swap under `dir="rtl"`.

<Stack orientation="horizontal" gap={5}>
  <Popconfirm title="Delete this row?" confirmText="Delete" direction="top">
    <Button kind="tertiary" size="small">Top</Button>
  </Popconfirm>
  <Popconfirm title="Delete this row?" confirmText="Delete" direction="bottom" align="start">
    <Button kind="tertiary" size="small">Bottom start</Button>
  </Popconfirm>
  <Popconfirm title="Delete this row?" confirmText="Delete" direction="right">
    <Button kind="tertiary" size="small">Right</Button>
  </Popconfirm>
</Stack>

## Layering

### Portal

Left unset, `portalPopover` moves the popover to a portal when a box around it would cut it off, such as a box with `overflow: hidden` or a table's scroll area, and the popover follows its trigger as that box scrolls. Set it to `true` to always portal, or to `false` to keep the popover in place. Portalled content leaves its container in the DOM, so CSS that targets it as a descendant of the container does not match it.

<Box padding={5} border="subtle" maxWidth="16rem" overflow="hidden">
  <Popconfirm title="Revoke this API key?" description="Clients that use it stop working." confirmText="Revoke">
    <Button kind="danger-tertiary" size="small">Revoke key</Button>
  </Popconfirm>
</Box>

### In a Modal

Inside a `Modal`, the popover always renders in a portal, so the modal's scroll area can't cut it off and it stays above the modal. <DocKbd label="Escape" /> closes only the popconfirm, and a second press closes the modal. The popconfirm closes when the modal does. Set `portalPopover` to `false` to keep it in place.

<FileSource src="/framed/Popconfirm/PopconfirmModal" />

## Closing

The cancel button, <DocKbd label="Escape" />, a click outside and a second click on the trigger close the popconfirm and dispatch `cancel`. Confirming closes it too, or, with `confirm`, once the work succeeds.

Focus returns to the trigger when the popconfirm closes, except after an outside click, which keeps the focus the click made. If confirming removes the trigger, such as a deleted row, move focus to what comes next yourself, as the [table row](#table-row) example does.

## Reactive

Bind `open` to open the popconfirm from somewhere else, such as a keyboard shortcut or a menu item. The popover places itself next to its slot, so keep an element there.

<FileSource src="/framed/Popconfirm/PopconfirmControlled" />

## Events

| Event | Fires when | `event.detail` |
| --- | --- | --- |
| `confirm` | The confirm button is clicked. With `confirm` set, the work starts. | None |
| `confirm:error` | The `confirm` promise rejects, or `confirm` throws. | `error`, what it threw |
| `cancel` | The user backs out. Closing it yourself, such as after async work succeeds, isn't a cancel. | `trigger`: `"cancel-button"`, `"escape-key"`, `"outside-click"` or `"trigger"` |
| `open`, `close` | `open` changes, whatever the cause. | None |

```svelte
<Popconfirm title="Delete this row?" on:confirm={handleDelete}>
```

## Patterns

### Table row

Put the popconfirm in a cell. The table's scroll area would cut the popover off, so it moves to a portal on its own, and follows its trigger when the table scrolls. A click on the trigger also reaches a row's `on:click:row` handler, as with any button in a row. Deleting a row removes the button that had focus, so the example moves focus to the next row's button.

<FileSource src="/framed/Popconfirm/PopconfirmTableRow" />

### Remove a tag

Make the tag `interactive`, so it is a button the keyboard can reach. A filterable tag works too: its close button is the trigger. Remove the tag from the popconfirm's `on:confirm`, not the tag's `on:close`, which fires on the click that opens the popconfirm.

<FileSource src="/framed/Popconfirm/PopconfirmRemoveTag" />

### Discard a draft

Ask only when there is something to lose.

<FileSource src="/framed/Popconfirm/PopconfirmDiscardDraft" />

## Usage

Popconfirm sits between doing the action and a full-screen decision.

| Use | When |
| --- | --- |
| Popconfirm | The action is small and tied to one control: deleting a row, removing a tag, discarding a draft. The user's eyes are already on the button. |
| [ConfirmModal](/components/ConfirmModal) | The action is irreversible or high-stakes: deleting a project, revoking access for a team, anything the user should type a phrase to confirm. |
| Neither | The action can be undone. Do it and offer an undo in a toast instead. |

| Do | Why |
| --- | --- |
| Phrase `title` as a question that names the thing: "Delete Load Balancer 3?" | The title is the dialog's name, so a screen reader user hears what is at stake. |
| Label the buttons with verbs: "Delete" and "Keep editing" | "OK" and "Yes" don't say what happens. |
| Give an icon-only trigger an `iconDescription` | The trigger is a button with no visible text. |
| Use [ConfirmModal](/components/ConfirmModal) for irreversible, high-stakes actions | A popover is easy to dismiss and skim past. |
| Don't ask for actions the user can undo | A confirmation on every click teaches people to click through it. |
