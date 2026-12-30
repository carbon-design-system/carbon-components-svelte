---
description: CodeEditor is a text field for code, with line numbers, colors, and each problem at the end of its line.
keywords: ["code", "editor", "ide", "json", "yaml", "query", "syntax highlighting", "lint", "diagnostics"]
---

<script>
  import { CodeEditor } from "carbon-components-svelte";
</script>

## Basic

Bind to `value`, and name the field with `labelText`, such as the name of the file. The field is a `textarea`, so undo, dictation and forms work as in any other field. Enter keeps the indent of the line.

Pass `tokenize` from the [syntax subpackage](/components/CodeSnippet#syntax-subpackage) to `highlight` to color the code, and load `css/syntax-tokens.css` and `css/syntax.css`. Any function that returns `{ type, text }` runs works. `language` is passed on to it.

<FileSource src="/framed/CodeEditor/CodeEditorBasic" />

To show code that nobody edits, use [CodeSnippet](/components/CodeSnippet).

To suggest names as the reader types, add [CodeHint](/components/CodeHint).

## Problems

Pass what is wrong in the code to `problems`. Each has a `line` and a `text`, both lines and columns count from 1, and `column` and `endColumn` mark a part of the line. `endColumn` is the column after the last marked character. Without them the whole line is marked.

Keep `text` to a few words, since it stands at the end of the line. In a field narrower than 672px it moves below the code. Screen readers hear it when the caret comes to the line. A line with several problems shows the first.

Give a problem a `fix` for a button that replaces the marked code with `value`, in one step that undo takes back. The `fix` event runs first, and `preventDefault()` leaves the code as it is, so a page can make a larger change itself.

<FileSource src="/framed/CodeEditor/CodeEditorProblems" />

## Indent with Tab

Tab moves to the next field, as elsewhere on the page. Where the editor is the page, set `indentWithTab` to `true`: Tab then indents the selected lines and Shift+Tab outdents them. Escape, then Tab, leaves the field, and a line below the code says so. Set `leaveText` to `""` only if the page says it elsewhere.

Set `indent` to `"tabs"` to indent with tabs, and `tabSize` to the number of columns.

## Go to a line

`goTo(line, column)` focuses the field, puts the caret there and brings it into view. Bind to `caret` to show where the caret is.

<FileSource src="/framed/CodeEditor/CodeEditorGoTo" />

## Height

The field is `24rem` high and scrolls. Set `height` to another CSS length, to `"100%"` to fill a parent that has a height, or to `"auto"` to be as high as the code.

<CodeEditor labelText="Query" height="auto" value={"select region, count(*)\nfrom payments\ngroup by region"} />

## Read-only

Set `readonly` to `true` to keep the code from being changed. The reader can still move through it, select it and copy it.

<CodeEditor readonly labelText="regions.ts" height="auto" value={'// Generated from regions.yaml\nexport const REGIONS = ["eu-de", "us-south"];'} />

## Long files

Only the lines in view are drawn and colored, but the browser lays out the whole text again with each key. Typing stays quick up to about 10,000 lines. Show a longer file with `readonly`.
