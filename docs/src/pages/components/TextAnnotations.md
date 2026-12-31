---
components: ["TextAnnotations"]
description: Text annotations mark words in a text and list the comments on them beside it. The marks follow the words when the text changes.
keywords: ["annotation", "comment", "highlight", "review", "margin", "quote", "contract", "document"]
---

## Default

The text goes in the default slot. Each of the `annotations` has the words it is about: `quote` is the words, `range` is where they stand, and `prefix` and `suffix` are what stands around them. Draw its comments in the `thread` slot, such as with a [CommentThread](/components/CommentThread) that hides its field with `hideReply` unless the thread is `active`.

The component fills a container that has a height. The text and the list scroll by themselves. Below 768 pixels the list is a bar under the text, and opens over the lower half.

<FileSource src="/framed/TextAnnotations/TextAnnotations" />

For comments on the lines of a change, use a [DiffViewer](/components/DiffViewer). For comments on a record as a whole, use an [ActivityFeed](/components/ActivityFeed).

### New comments

Select words, and a "Comment" button shows below them. It opens a field in the list, at the place of the words. On `comment`, add an annotation with the `range`, `quote`, `prefix` and `suffix` of the event, and its `text` as the first comment. The new one becomes active.

To save it first, call `preventDefault()` on the event. The field then stays open until an annotation with the same `quote` and `range` comes.

A new comment with text in it stays in the list while the user reads on. Bind to `value` to keep it for the next visit. Give `triggers` to mention people, and `helperText` to say who gets a message. Set `readonly` for a text that users can't comment on.

### Active comment

A press on marked words, or focus in the list, makes a comment active. Words can have more than one comment: the first press takes the shortest quote, and each further press the next one. Bind to `activeId` to know which one is active, or set it to go to one. The text and the annotations can load later: the component goes there once both are in, unless the reader has scrolled by then.

When the active annotation is taken out, `activeId` becomes `null`. If the focus was in it, the focus goes to the next words in the list, and that comment becomes active.

### Done

Set `done` on an annotation that is dealt with. Its words lose their mark, and the number beside the title doesn't count it. It stays in the list.

## When the text changes

The words are found again after each change to the text. Words that were changed say what they were, and words that are gone keep their place in the list.

On `reanchor`, store the `changes` with the annotations. The next change then starts from where the words are now. The `quote` stays as it was.

<FileSource src="/framed/TextAnnotations/TextAnnotationsChanged" />

What counts as the same words:

- Words with the same text and part of what stood around them.
- Up to 32 characters that stand in the same place, such as "sixty" for "thirty".
- A sentence, or a longer passage, that is at least half the same. A different sentence in its place is a new one.
- The same words elsewhere are other words, and the comment doesn't move to them.

In a text that is being edited, the words are looked for once there is a pause.

### Ranges

`range` counts the characters of the text as it reads: any white space is one character, and so is the space between two paragraphs. Markup doesn't count, so a word can become bold or a link. Keep buttons and other controls out of the slot, since their words count too.

## Keyboard

The text is one tab stop. The words in the list are buttons, one for each comment. To select words, turn on caret browsing in the browser, or start from the words of a comment, where <DocKbd label="Escape" /> puts the caret.

| Key | Action |
| :--- | :--- |
| <DocKbd label="ArrowUp" />, <DocKbd label="ArrowDown" /> | Scroll the text |
| <DocKbd label="Shift" />+<DocKbd label="ArrowRight" />, <DocKbd label="Shift" />+<DocKbd label="ArrowDown" /> | Select words from the caret on |
| <DocKbd label="Tab" /> with words selected | Go to "Comment" |
| <DocKbd label="Enter" /> on the words in the list | Go to them in the text |
| <DocKbd label="Escape" /> in the text | Drop the selection |
| <DocKbd label="Escape" /> in the list | Go back to the words in the text, unless a field has text |
