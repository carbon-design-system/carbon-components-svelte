---
components: ["NotificationQueue"]
description: Notification queues provide an imperative API for managing toast notifications — handling positioning, deduplication, and overflow from anywhere in your app.
keywords: ["snackbar"]
---

<script>
  import { NotificationQueue } from "carbon-components-svelte";
</script>

## Basic

Use `bind:this` to get a queue reference, then call `add()` to show notifications. The queue uses underlying [ToastNotification](ToastNotification) components, manages positioning, and removes notifications when they time out or are closed.

While the pointer or focus is in the queue, every toast's timer pauses, so
users can finish reading. Each timer then resumes with the time it had
left.

The toasts also stay in place while the pointer is in the queue. A closed
toast leaves an empty space, so the next close button does not slide under
the pointer. A new toast appears at the end away from the screen edge, and
a full queue drops its oldest toast only when the pointer and focus leave.

<FileSource src="/framed/NotificationQueue/NotificationQueueBasic" />

## Positioning

Configure where the queue and its notifications render on screen.

### Screen position

Configure queue position with the `position` prop. Supported values are `top-left`, `top-center`, `top-right` (default), `bottom-left`, `bottom-center`, and `bottom-right`.

`top-start`, `top-end`, `bottom-start`, and `bottom-end` follow the text direction, so `end` is the left side in right-to-left. Their toasts are 352px wide at every window size above 672px. Prefer `bottom-end`: at the top, toasts cover the buttons of a page title.

The top-right position assumes usage of the [UIShell](/components/UIShell) component. While a [SidePanel](/components/SidePanel) without an overlay is open, toasts stand beside it. When the window has no room for both, they overlap. Customize placement with [offset props](#custom-offsets).

<FileSource src="/framed/NotificationQueue/NotificationQueuePosition" />

### Custom offsets

Customize queue placement with `offsetTop`, `offsetBottom`, `offsetLeft`, and `offsetRight`. Useful for positioning notifications below headers or adjusting spacing.

The default `offsetTop` clears the UI Shell header, and an above-header [ShellBanner](/components/ShellBanner) too, through `--ccs-shell-offset`. A custom `offsetTop` replaces it, so add the property back when you set your own: `calc(var(--ccs-shell-offset, 0px) + 5rem)`.

The same goes for `offsetLeft` and `offsetRight`, which clear an open side panel through `--ccs-panel-offset-left` and `--ccs-panel-offset-right`: `calc(var(--ccs-panel-offset-right, 0px) + 2rem)`.

<FileSource src="/framed/NotificationQueue/NotificationQueueOffsets" />

### Z-index

Specify the stacking order of the queue with `zIndex`. Defaults to `9000`, matching the z-index used by [Modal](/components/Modal).

```svelte
<NotificationQueue zIndex={2000} />
```

Lower the value if the queue should render behind other fixed UI instead.

## Transition

Notifications appear and leave at once by default. Set `transition` on the queue to fly each toast in from the edge the queue sits on: 32 px from the side for the corner positions, and 16 px from above or below for `top-center` and `bottom-center`. `true` uses Carbon's fly (`moderate02`, 240 ms). A toast's height grows and shrinks with it, so the others slide to make room. Removing a toast with `remove`, `clear()`, `maxNotifications` or its close button plays the same exit. Fly parameters such as `{ mode: "expressive" }` customize it, and `{ fn }` swaps in another [transition](/motion#transitions). Under `prefers-reduced-motion: reduce` toasts appear and leave at once. Without `transition`, the queue uses `notification` from [`Motion`](/motion#app-wide-defaults).

Set `transition` on a single notification to override the queue for that one, or to `false` to turn it off. While the pointer is in the queue, a closing toast keeps its height and the empty space waits for the exit to end, so the toasts below stay under the pointer.

<FileSource src="/framed/NotificationQueue/NotificationQueueTransition" />

| Do | Why |
| :--- | :--- |
| Set `transition` once, on the queue. | Every toast flies from the queue's edge, and the stack slides as one. |
| Keep a custom `fn` from changing the toast's height. | The queue keeps the space under the pointer by not shrinking the toast. A transition that shrinks it moves the stack. |

## Managing notifications

The queue tracks notifications by id, so `add`, `update`, `remove`, and the `maxNotifications` limit all key off the same identifier.

Since each queued notification renders as a [ToastNotification](/components/ToastNotification), `add` also accepts that component's `pauseOnHover`, `role`, `fullWidth`, `statusIconDescription`, and `actionable` props.

Each toast is announced once, also while a modal dialog is open, and again when `update` changes its text. The message comes from a live region that is in the page before the first toast, so the toast itself has no `status` role. For an urgent error, set `role` to `"alert"`.

### Deduplication

By default, id is optional; a unique id is generated for each notification. The queue [keys](https://svelte.dev/docs/svelte/each#Keyed-each-blocks) notifications by id for performance.

Notifications are deduplicated by id. Adding a notification with an id that already exists in the queue is ignored. To change an existing notification in place, use [update](#update).

<FileSource src="/framed/NotificationQueue/NotificationQueueDeduplication" />

### Update

Use `update(id, patch)` to change an existing notification in place. The patch merges into the matching notification, useful for reflecting progress (for example, transitioning a loading toast to success without removing and re-adding it).

`update` returns true if a notification with the given id was found, false otherwise.

<FileSource src="/framed/NotificationQueue/NotificationQueueUpdate" />

### Max notifications

By default, the queue displays a maximum of 3 notifications. When the limit is exceeded, the oldest notification is removed automatically. While the pointer or focus is in the queue, the removal waits until both leave.

Customize the limit with `maxNotifications`.

<FileSource src="/framed/NotificationQueue/NotificationQueueMax" />

### Keep all notifications

Set `moreText` so that no notification is removed for the limit. A line beside the toasts says how many more there are. Toasts with an action show first, then the newest. The others wait, with the time they have left, and one of them shows when another goes. On a phone, one shows at a time. Every toast is announced when it is added, also one that waits.

Set `onMore` to make the line a button, for example to open a panel with all notifications.

<FileSource src="/framed/NotificationQueue/NotificationQueueMore" />

### Remove and clear

Use `remove(id)` to programmatically remove a specific notification, or `clear()` to remove all notifications at once.

<FileSource src="/framed/NotificationQueue/NotificationQueueRemove" />

## Keep a list of messages

A toast is gone after a few seconds. To give users a place to read it again, create a list with `createMessages` and pass it as `messages`. The queue shows the toasts, and your bell, panel or page reads the same store, so you write each message once.

```js
import { createMessages } from "carbon-components-svelte";

const messages = createMessages();
const { attention, unread } = messages;
```

| Moment | Toast | List |
| :--- | :--- | :--- |
| A message with `needsAction` | Shows until it is closed | Counts in `$attention` until `resolve` |
| A message with `progress`, for a job that runs | 5 seconds, and again when the job ends | Changes with `update` |
| `resolve(id, { by })` | 5 seconds, with who solved it | A success, with `resolved` |
| Any other message | 5 seconds, 10 with an `action` | Counts in `$unread` until it is read |
| A message with `silent`, such as news from somebody else | None | Counts in `$unread` until it is read |

A closed toast stays in the list. A toast with more than 80 characters shows for longer.

Use `update` for a job that runs again, so that it stays one message. Messages with the same `key` also become one, until it is read or solved. Give each an `item`, and a `title` that is a function of all items:

```js
messages.add({
  key: "restart",
  item: "web-01",
  title: (items) =>
    items.length === 1
      ? `${items[0]} restarted`
      : `${items.length} instances restarted`,
});
```

`markRead(id)` and `markAllRead()` don't change `$attention`, only `resolve` does. `remove(id)` returns a function that puts the message back, for an Undo button.

The list saves nothing. Load the messages of your server with `createMessages(list)` or `messages.set(list)`, which show no toasts. With server-side rendering, create the list in a component and not in a module, or users share it.

To show the list behind a bell, use [NotificationsPanel](/components/NotificationsPanel).

For a toast that doesn't belong in the list, such as "Copied", call `add()` on the queue. Set `toastProps` for what all toasts share, such as `lowContrast`.

<FileSource src="/framed/NotificationQueue/NotificationQueueMessages" />

### Undo

Use `undoable` for something that can be taken back, such as deleting a row. It adds a message with an Undo button, which stays in the list after the toast is gone.

`commit` runs at once and not when the toast is gone, so nothing is lost when the page closes. `undo` runs after `commit` has ended. It removes the message.

| When it fails | Message | You do |
| :--- | :--- | :--- |
| `commit` | Says `error`. Without `error`, it goes. | Put the row back. `undoable` rejects with the reason. |
| `undo` | Says `undoError` and keeps its button. | Nothing |

After you delete a row, move the focus to the next one. After Undo, move it to the row that came back.

<FileSource src="/framed/NotificationQueue/NotificationQueueUndoable" />

### Follow a job

Use `promise` for a job with one message from start to end. Its toast shows for 5 seconds, and again when the job ends. In between, a [NotificationsPanel](/components/NotificationsPanel) has it under "Running". `loading`, `success` and `error` are a title or more of the message, and the last two can be functions of the result.

`promise` returns the promise you pass, so it still rejects when the job fails. Give `loading` an `id`, so that a job that runs again takes over the message and leaves no error behind.

A job without a `progress.value` has a spinner. If you know how far it is, call `update` with the same `id`.

<FileSource src="/framed/NotificationQueue/NotificationQueuePromise" />

## Use the queue in other components

Put the page inside the queue, and call `getNotificationQueue()` in any component of it. It returns `add`, `update`, `remove` and `clear`, and the `messages` of the queue. It throws outside of a queue. With server-side rendering, this gives each request its own list.

```svelte
<!-- App.svelte -->
<NotificationQueue messages={createMessages()} position="bottom-end">
  <Page />
</NotificationQueue>
```

```svelte
<!-- Page.svelte -->
<script>
  import { Button, getNotificationQueue } from "carbon-components-svelte";

  const { add, messages } = getNotificationQueue();
</script>

<Button on:click={() => add({ kind: "success", title: "Copied" })}>
  Copy
</Button>
```

## With an open dialog

While a [Modal](/components/Modal) or another modal dialog is open, toasts wait behind it. They are hidden, their `timeout` stops, and they show and are announced once the dialog has closed. For a message about the dialog itself, use an [InlineNotification](/components/InlineNotification) in it, or put a `NotificationQueue` inside the dialog.

## Actions

Pass `action` to add one action, such as an undo or a retry, with a label and an `onClick` handler. Set `href` to render the action as a link. The toast closes after the handler runs. Call `event.preventDefault()` in the handler to keep it open, for example to show progress with [update](#update).

A toast with an action does not time out, since a timer could remove it before a keyboard or screen reader user reaches it. It stays until the user acts or closes it, or the app removes it. When the queue is full, toasts without an action are removed first.

The toast does not take focus when it opens, so focus stays where the user is working. The queue is a landmark named "Notifications" (set `labelText` to rename it). Press <DocKbd label="F6" /> to move focus to the newest toast, and <DocKbd label="F6" /> or <DocKbd label="Shift" />+<DocKbd label="F6" /> to return.

Set `actionable` to `true` only when the toast answers something the user just did and needs a response. The toast then becomes an `alertdialog` and takes focus, as in [ToastNotification](/components/ToastNotification#actionable).

<FileSource src="/framed/NotificationQueue/NotificationQueueActions" />

## Persistent

Create persistent notifications that do not auto-dismiss by omitting timeout and hiding the close button with `hideCloseButton`.

These notifications remain visible until programmatically removed.

<FileSource src="/framed/NotificationQueue/NotificationQueuePersistent" />
