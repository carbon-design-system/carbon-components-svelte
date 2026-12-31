---
description: CodeFind is the bar that finds and replaces text in a CodeEditor, with a count, a step to each match, and one undo for all of them.
keywords: ["find", "replace", "search", "code", "editor", "ide", "match case"]
components: ["CodeFind"]
---

## Basic

Place `CodeFind` above a [CodeEditor](/components/CodeEditor) and pass it the `ref` of the editor as `field`. It finds, marks and replaces in the editor itself, so the page only gives it a place.

<DocKbd label="Ctrl" /> + <DocKbd label="F" />, or <DocKbd label="Command" /> + <DocKbd label="F" /> on a Mac, opens it while the focus is in the editor. Elsewhere on the page the key still opens the search of the browser. Bind to `open` for a button that opens it too.

<FileSource src="/framed/CodeFind/CodeFindBasic" />

In a flex column, an editor with `height="100%"` takes the height that the bar leaves, and scrolls.

## Find

The search takes the text as it is typed: accents, spaces and signs all count, and there are no patterns. "Match case" also tells uppercase from lowercase. Text selected within a line goes into the field when the bar opens.

The current match is the first one from the caret on. On <DocKbd label="Escape" /> or "Close", it is selected in the editor, ready to type over.

## Replace

"Replace" changes the current match and goes to the next one. "Replace all" changes every match, and one undo takes them all back. An empty field deletes the matches.

Set `replace` to `false` to only find. An editor that is `readonly` never shows the fields to replace.

<FileSource src="/framed/CodeFind/CodeFindReadonly" />

## Sizes

Set `size` to that of the [ActionBar](/components/ActionBar) above the editor: `"xs"`, `"sm"`, `"md"` or `"lg"`. From 45rem of its own width, the bar stands in one row, and otherwise in two.

## Keyboard

| Key | Action |
| :--- | :--- |
| <DocKbd label="Ctrl" />+<DocKbd label="F" /> or <DocKbd label="Command" />+<DocKbd label="F" /> | Open the bar, or select the text to find |
| <DocKbd label="Enter" /> | Go to the next match, or replace and go on in "Replace with" |
| <DocKbd label="Shift" />+<DocKbd label="Enter" /> | Go to the previous match |
| <DocKbd label="Tab" /> | Go from "Find" to "Replace with" to "Close" to the editor |
| <DocKbd label="Right" />, <DocKbd label="Left" /> | Go to the buttons of a row, from the end of the text in its field |
| <DocKbd label="Escape" /> | Close the bar and select the match in the editor |

## Accessibility

The bar is a `search` landmark. Name it with `aria-label` on a page with more than one. Focus stays where it is while the reader steps through the matches or replaces them. Screen readers hear the count, and on each step the line of the match.
