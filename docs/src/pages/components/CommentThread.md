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

## Not sent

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
