---
components: ["NotificationsPanel"]
description: The messages behind the bell of a header. What needs somebody comes first, then the jobs that run, then the rest by day.
---

<script>
  import { NotificationsPanel } from "carbon-components-svelte";
</script>

## In a header

Create one list with [createMessages](/components/NotificationQueue#keep-a-list-of-messages), and pass it to the queue and the panel. The queue shows a toast, and the panel keeps the message.

Put the panel in an [anchored](/components/UIShell#anchored-panel) `HeaderAction`. Show `$attention` as the number on the bell, and a dot for `$unread`. While the panel is open, new messages appear in it and not as toasts.

<FileSource src="/framed/NotificationsPanel/NotificationsPanelHeader" />

## Order

| Group | Messages | Leaves the group |
| :--- | :--- | :--- |
| `attentionText` | With `needsAction` | With `resolve`, also when somebody else solved it |
| `runningText` | With `progress` | When `update` sets `progress` to `undefined` |
| A day | All others, newest first | |

Set `priority` on a message with `needsAction` that can't wait. The highest number comes first in its group, then the newest message, so `maxMessages` doesn't leave it out. Without `priority`, it is `0`. Nothing moves while the panel is open: a message that arrives comes first, and has its place by `priority` when the panel opens again.

```js
messages.add({
  title: "Checkout is down in 3 regions",
  needsAction: true,
  priority: 1,
});
```

Solving a message moves it to its day, with who solved it below the title. Set `resolvedText` to change that text.

Days and times are in the locale and time zone of the user. Set `locale` and `timeZone` to change them. With server-side rendering, also set `now`, so that the server and the client agree.

## Reading

Opening the panel marks nothing as read. Opening a message does, and so does its action. The menu of each message marks it as read or unread, and `markAllReadText` does it for all. The number on the bell stays until a message is solved.

Set `href` on a message to make its title a link. In a `HeaderAction`, following it closes the panel. Without `href`, listen to `open:message`. Call `event.preventDefault()` to leave the message unread.

```svelte
<NotificationsPanel
  {messages}
  on:open:message={({ detail }) => showDetails(detail.message)}
/>
```

## Removing

The menu of a message has "Remove". A line at the top then offers Undo, until the next message is removed. Focus moves to the next message, and Undo moves it back.

There is no button that clears all, since it would also remove what needs attention.

## Settings

Set `settingsText` to show a button in the heading. The menu of each message then also has "Change what I get". Both dispatch `settings`, the menu with its `message`, so you can open the right setting.

Put other controls, such as a switch for all toasts, in the `actions` slot.

## All notifications

Set `viewAllText` and `viewAllHref` to link to a page with all messages. The panel then shows the first `maxMessages` messages, 30 by default. Without `viewAllText`, it shows all of them.

Use `emptyDescription` to say what shows up here, so an empty panel explains itself.

## Keyboard

| Key | Action |
| :--- | :--- |
| <DocKbd label="ArrowDown" />, <DocKbd label="ArrowUp" /> | Move to the next or previous message |
| <DocKbd label="Home" />, <DocKbd label="End" /> | Move to the first or last message |
| <DocKbd label="Enter" /> | Open the message |
| <DocKbd label="Delete" />, <DocKbd label="Backspace" /> | Remove the message |
| <DocKbd label="Tab" /> | Move to the menu and the action of a message |
