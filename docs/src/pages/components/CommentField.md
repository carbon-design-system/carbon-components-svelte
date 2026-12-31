---
components: ["CommentField"]
description: A comment field is one line that grows with the text. Its buttons appear with the first character, with a line that says who gets a message.
keywords: ["comment", "reply", "thread", "note", "mention", "discussion"]
---

<script>
  import { Button, CommentField } from "carbon-components-svelte";
</script>

## Default

On `submit`, add `text` to your comments. The field is then empty and keeps the focus. "Cancel" empties it too.

The buttons appear with the first character and not on focus, so nothing moves when somebody only passes through the field with <DocKbd label="Tab" />.

<FileSource src="/framed/CommentField/CommentField" />

To talk to an assistant, with files, a stop button and earlier prompts, use a [PromptInput](/components/PromptInput).

## Mentions

Pass the same `triggers` as to [Mentions](/components/Mentions). `submit` has the `mentions` of the text, each with its `id` and its place. To change a comment, set both `value` and `mentions`.

Say in `helperText` who gets a message before it is sent. Only the page knows who that is: a person who can't open it, or was told already, gets none. Screen readers hear it at the field and at the button.

<FileSource src="/framed/CommentField/CommentFieldMentions" />

## Open

Set `open` to show the buttons from the start, such as for a new comment on something or to change a comment. Take the field away on `cancel`, which <DocKbd label="Escape" /> also fires while there is no text.

<FileSource src="/framed/CommentField/CommentFieldOpen" />

## Keep the text

Call `preventDefault()` on `submit` when the comment can't be sent, and the text stays in the field.

```svelte
<CommentField
  on:submit={(event) => {
    if (!navigator.onLine) event.preventDefault();
    else send(event.detail);
  }}
/>
```

## A button beside the field

Use the `end` slot for a button that belongs to the whole thread. It gives its place to the text as soon as there is one.

<CommentField labelText="Reply">
  <Button slot="end" kind="ghost" size="field">Done</Button>
</CommentField>

## Keyboard

| Key | Action |
| :--- | :--- |
| <DocKbd label="Enter" /> | Start a new line |
| <DocKbd label="Ctrl" />+<DocKbd label="Enter" />, on a Mac also <DocKbd label="Cmd" />+<DocKbd label="Enter" /> | Send |
| <DocKbd label="Escape" /> | Close the menu of a mention. Without one, cancel while `open` is set and there is no text |
