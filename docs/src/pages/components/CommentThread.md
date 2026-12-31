---
components: ["CommentThread"]
description: A comment thread holds what people say about one thing, with a field to answer and a button to end it. Once it is done, it folds to one line.
keywords: ["comment", "reply", "discussion", "review", "resolve", "annotation", "mention"]
---

## Default

The page owns `comments`, `done` and what happens to them. Change them on `reply`, `edit`, `delete`, `done` and `reopen`. Set `userId` to the author id of the user: only their own comments have a menu.

Say in the `about` slot what the thread is about, unless it stands right beside it.

<FileSource src="/framed/CommentThread/CommentThread" />

For a single field with no thread yet, use a [CommentField](/components/CommentField). For a conversation, use a [ChatLog](/components/ChatLog).

### Done

A thread with `done` folds to one line that says who ended it, and when. "Done" asks nothing, since "Reopen" takes it back. An answer reopens the thread too: its button says so, and `reply` has `reopens`.

A thread stays open when somebody else ends it while the user writes.

### Who gets a message

Give `helperText` a function that names the people a comment will notify. While a comment is being changed it gets the `comment` too, whose `mentions` were told already. Keep the `mentions` of `reply` and `edit` with each comment, so their names stay bold.

### Many replies

From five comments on, the thread shows the first and the last two, and a button for those between them. A comment that isn't sent always shows, and what somebody has read doesn't fold again.

### Many threads

In a list of threads, set `hideReply` on all but the current one. The thread then shows without its field and "Done". A field that has text in it stays. For threads on words in a text, use [TextAnnotations](/components/TextAnnotations).

## Saving comments

`createCommentThread` does the work of the page. It shows what the user does at once, keeps a comment that wasn't sent with its text, and takes back a deletion that failed. Its methods have the names of the events. It doesn't touch the DOM, so it is safe to create on the server.

```svelte
<script>
  import { CommentThread, createCommentThread } from "carbon-components-svelte";

  export let data;

  const thread = createCommentThread({
    user: data.user,
    comments: data.comments,
    done: data.done,
    onReply: ({ comment, reopens }) => post("/comments", { comment, reopens }),
    onEdit: ({ comment, text, mentions }) =>
      patch(`/comments/${comment.id}`, { text, mentions }),
    onDelete: ({ comment }) => remove(`/comments/${comment.id}`),
    onDone: () => post("/done"),
    onReopen: () => remove("/done"),
    onError: ({ action }) => notify(`Could not ${action}`),
  });
  const { editingId } = thread;
</script>

<CommentThread
  userId={data.user.id}
  comments={$thread.comments}
  done={$thread.done}
  bind:editingId={$editingId}
  on:reply={thread.reply}
  on:edit={thread.edit}
  on:delete={thread.delete}
  on:retry={thread.retry}
  on:done={thread.done}
  on:reopen={thread.reopen}
/>
```

Turn the connection off in this example to see what fails, and on again to send it.

<FileSource src="/framed/CommentThread/CommentThreadStore" />

### Requests

Each request can return a promise. Throw to say that it failed: a `fetch` that answers with an error doesn't throw by itself.

| Request | While it runs | When it fails |
| :--- | :--- | :--- |
| `onReply` | The comment shows as "Sending" | It stays as "Not sent", with "Try again" |
| `onEdit` | The field stays open and can't be changed | The new text stays in the open field |
| `onDelete` | The comment is gone | It comes back |
| `onDone`, `onReopen` | The thread is done, or open | It is as it was |

A new comment has an `id` made in the browser. Save it with that, or return the one from the server: what `onReply` and `onEdit` return is merged into the comment.

A deletion, "Done" and "Reopen" show no error by themselves. Tell the user in `onError`, such as with a [notification](/components/ToastNotification).

### Comments of others

Call `update` with what the server has now, such as from a socket. Comments that aren't sent stay at the end.

```js
socket.on("comments", (comments) => thread.update({ comments }));
```

## Without the store

Add a comment at once with the `state` `"sending"`. Remove the state when it is saved, and set it to `"failed"` when that fails. The comment then keeps its text and has "Try again".

<FileSource src="/framed/CommentThread/CommentThreadFailed" />

To keep a changed comment open until it is saved, call `preventDefault()` on `edit`, and set `editingId` to `null` once it is. With the state `"failed"`, the text stays in the open field.

```svelte
<CommentThread
  bind:editingId
  on:edit={async (event) => {
    event.preventDefault();
    if (await save(event.detail)) editingId = null;
  }}
/>
```

## Delete

`delete` asks nothing by itself. Ask in a [Modal](/components/Modal) when a comment can't be brought back. The focus goes on to the next comment.

Set `deleted` on a first comment that has replies, so that a line stands in its place. Remove any other comment.

<FileSource src="/framed/CommentThread/CommentThreadDelete" />

## Text

The text is plain. Its mentions are bold, and addresses become links. Draw it yourself in the `text` slot, such as with [Markdown](/components/Markdown).

```svelte
<CommentThread {comments}>
  <svelte:fragment slot="text" let:comment>
    <Markdown source={comment.text} />
  </svelte:fragment>
</CommentThread>
```

## Keyboard

The comments are a list and no tab stops. Only their buttons are.

| Key | Action |
| :--- | :--- |
| <DocKbd label="Enter" /> | Start a new line |
| <DocKbd label="Ctrl" />+<DocKbd label="Enter" />, on a Mac also <DocKbd label="Cmd" />+<DocKbd label="Enter" /> | Send, or save a changed comment |
