---
description: CodeHint suggests names as someone types code in a CodeEditor or a TextArea, with the type and description of each.
keywords: ["autocomplete", "intellisense", "completion", "suggestions", "code", "editor", "ide"]
---

## Basic

Pass the `ref` of a [CodeEditor](/components/CodeEditor) or a [TextArea](/components/TextArea) to `field`, and what can be written to `items`. `CodeHint` renders no field and works out no names: the page, or a language server behind it, says what fits.

Type a dot after `payments` to open the list, and keep typing to narrow it. The best match is active from the start, so <DocKbd label="Tab" /> writes it.

<FileSource src="/framed/CodeHint/CodeHintBasic" />

## Items

| Property | Shows |
| :--- | :--- |
| `text` | The name. The letters that match are marked |
| `secondary` | What it is, at the end of the row, such as its type |
| `group` | The heading it stands under, or `{ code }` for one that is code, such as a type. The group with the best match stands first, and one group alone has no heading |
| `code` | Its declaration, beside the list while the row is active |
| `description` | What it does, below the declaration |
| `insertText` | Nothing. It is written in place of `text`, such as `list()` for `list` |

The typed letters match in order, with others between them: `crat` finds `created_at`. Up to 100 names are shown.

Pass `highlight` and `language` to color the declaration, as for `CodeEditor`.

## Items for the place

Pass a function to give other names in other places. It gets the `line` and `column` of the word, the line `before` it, the `word` as far as it is typed, and the whole `code`. Return every name that fits the place: the list narrows them by the word itself.

### Async

The function can return a promise. It runs again with each letter, and only the newest answer counts. Pass `signal` to `fetch` to stop the request before it.

<FileSource src="/framed/CodeHint/CodeHintAsync" />

## When it opens

The list opens after a letter, or after a character of `openAfter`, which is a dot. Set it to `".:"` to open after a colon too, or to `""` to wait for a letter. It stays closed in a pasted text, after an undo, and once the only match is written in full.

In a [CodeEditor](/components/CodeEditor), the list stays inside the editor, and opens upwards near its end. A long description scrolls.

## In a TextArea

<FileSource src="/framed/CodeHint/CodeHintTextArea" />

For people, tickets and commands in a sentence, use [Mentions](/components/Mentions).

## Select

The `select` event runs before a name is written. Call `preventDefault()` to leave the code as it is, so the page can make a larger change itself, such as adding an import.

## Keyboard

| Key | Action |
| :--- | :--- |
| <DocKbd label="Ctrl" />+<DocKbd label="Space" /> | Open the list without typing |
| <DocKbd label="ArrowDown" />, <DocKbd label="ArrowUp" /> | Go to the next or the previous name, around the ends |
| <DocKbd label="PageDown" />, <DocKbd label="PageUp" /> | Go seven names down or up |
| <DocKbd label="Enter" /> or <DocKbd label="Tab" /> | Write the active name. When it is already written in full, close the list and do what the key does without it |
| <DocKbd label="Escape" /> | Close the list until the next word |

## Accessibility

Focus stays in the field, which points at the list and its active name with `aria-controls` and `aria-activedescendant`. A live region says how many names there are after a pause in typing. Name the list with `labelText`, and translate the announcement with `resultsText`.
