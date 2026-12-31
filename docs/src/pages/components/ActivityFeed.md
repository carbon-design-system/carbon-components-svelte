---
components: ["ActivityFeed"]
description: An activity feed shows comments and events in one list, the oldest first, with a field to write below. It opens at what is new since the last visit.
keywords: ["activity", "history", "comments", "events", "log", "audit", "stream", "timeline"]
---

## Default

`items` has the comments and the events. An event has the `kind` `"event"`, a `text` that goes on after the name of its `author`, and an `icon`. The page owns the items: change them on `comment`, `edit` and `delete`. Set `userId` to the author id of the user, so that only their own comments have a menu.

The feed fills a container that has a height: the field stands at the bottom, and the list above it scrolls. Elsewhere the feed is as high as its entries.

<FileSource src="/framed/ActivityFeed/ActivityFeed" />

For events alone, use a [Timeline](/components/Timeline). For what people say about one thing, use a [CommentThread](/components/CommentThread).

### What is new

Set `lastVisit` to the date when the user was here last. A line stands before the first entry by somebody else after that, and the feed opens there. Without one, it opens at the end.

Keep the date from before this visit while the page is open. Save a new one for the next visit.

## Entries that come in

Add new entries at the end of `items`. A user who is at the end sees them right away. For someone who reads further up, the list stays where it is, and a button says how many there are.

Set `earlier` to how many entries there are before the first one. On `earlier`, add them at the start of `items` and lower the number. The list stays where it is then too.

<FileSource src="/framed/ActivityFeed/ActivityFeedLive" />

## Saving comments

[createCommentThread](/components/CommentThread#saving-comments) works here as well. It shows a comment at once and keeps the text of one that wasn't sent. Put its comments in order with the events.

```svelte
<script>
  $: items = [...$thread.comments, ...events].sort(
    (a, b) => new Date(a.date) - new Date(b.date),
  );
</script>

<ActivityFeed
  {items}
  userId={user.id}
  bind:editingId={$editingId}
  on:comment={thread.reply}
  on:edit={thread.edit}
  on:delete={thread.delete}
  on:retry={thread.retry}
/>
```

## Events with links

Draw an event yourself in the `event` slot. The icon and the time stay.

```svelte
<ActivityFeed {items}>
  <svelte:fragment slot="event" let:event>
    {event.author.name} closed <Link href={event.href}>{event.text}</Link>
  </svelte:fragment>
</ActivityFeed>
```

The `text` slot does the same for the text of the comments, such as with [Markdown](/components/Markdown).

## Keyboard

The list is one tab stop once it scrolls. Its entries are none, only their buttons are.

| Key | Action |
| :--- | :--- |
| <DocKbd label="ArrowUp" />, <DocKbd label="ArrowDown" /> | Scroll the list |
| <DocKbd label="Enter" /> | Start a new line |
| <DocKbd label="Ctrl" />+<DocKbd label="Enter" />, on a Mac also <DocKbd label="Cmd" />+<DocKbd label="Enter" /> | Send, or save a changed comment |
