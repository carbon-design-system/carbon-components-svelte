---
components: ["ChatVersions"]
description: Chat versions turn between the versions of an answer or a question in one place, after "Try again" or an edit.
keywords: ["regenerate", "retry", "edit", "branch", "AI", "history"]
---

## Versions of an answer

"Try again" gives a second answer. Keep the first one, and put ChatVersions after the actions of the answer, in the same [ActionBar](/components/ActionBar). Bind `page` to choose the text that you show. Say in `note` what is different in a version, such as "Shorter" or the name of another model.

ChatVersions holds no messages. With a `count` of 1 it shows nothing, so it can stay in the page before there is a second version. In a narrow bar the note is cut off first, then the other actions go into the "More" menu.

<FileSource src="/framed/ChatVersions/ChatVersions" />

## Versions of a question

After an edit, put it in the `footer` of the question. Messages belong to the version they came after, so turning back brings them back too. The assistant should get only the versions that the user sees.

An action that was allowed and done isn't undone by an edit. Say so where it matters.

<FileSource src="/framed/ChatVersions/ChatVersionsQuestion" />

## Two answers side by side

To let the user choose between two answers, show both, each with a button.

<FileSource src="/framed/ChatVersions/ChatVersionsCompare" />

## Accessibility

ChatVersions is a group named by `labelText`. Name it after its message when both a question and its answer have versions. A change is announced, such as "2 of 3". At the first and the last version the arrow stays focusable and is marked as disabled, so the focus isn't lost. In an ActionBar the arrows are part of its one tab stop.

Keep the message in place when `page` changes and only replace its content. If the whole message is replaced, the focus on the arrow is lost with it.
