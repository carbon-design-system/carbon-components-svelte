---
description: CodeEditor is a text field for code, with line numbers, colors, and each problem at the end of its line.
keywords: ["code", "editor", "ide", "json", "yaml", "query", "syntax highlighting", "lint", "diagnostics"]
---

<script>
  import { CodeEditor } from "carbon-components-svelte";
</script>

## Basic

Bind to `value`, and name the field with `labelText`. The field is a `textarea`, so undo, dictation and forms work as in any other field. Enter keeps the indent of the line.

Pass `tokenize` from the [syntax subpackage](/components/CodeSnippet#syntax-subpackage) to `highlight` to color the code, and load `css/syntax-tokens.css` and `css/syntax.css`. Any function that returns `{ type, text }` runs works. `language` is passed on to it.

<FileSource src="/framed/CodeEditor/CodeEditorBasic" />

To show code that nobody edits, use [CodeSnippet](/components/CodeSnippet).

To suggest names as the reader types, add [CodeHint](/components/CodeHint). To find and replace, add [CodeFind](/components/CodeFind).

## In a form

The field takes the label, helper text, error, warning, `required` and `disabled` of a [TextArea](/components/TextArea), and works with [createForm](/components/Form#values-errors-and-changes). When an error stops the submit, the focus goes to the code and the caret stays where it was.

Use `invalid` for what keeps the code from being saved, and [`problems`](#problems) for what is wrong in a line. A problem alone doesn't stop a submit.

<FileSource src="/framed/CodeEditor/CodeEditorForm" />

## Page or pane

Set `flush` to `true` where the editor is the page or fills a pane, to leave out the fill, the line and the focus ring of a form field. The name of the file is usually in a tab or a title there, so hide the label with `hideLabel`, or use `aria-label` instead of `labelText`.

<FileSource src="/framed/CodeEditor/CodeEditorGoTo" />

`goTo(line, column)` focuses the field, puts the caret there and brings it into view. Bind to `caret` to show where the caret is.

## Problems

Pass what is wrong in the code to `problems`. Each has a `line` and a `text`, both lines and columns count from 1, and `column` and `endColumn` mark a part of the line. `endColumn` is the column after the last marked character. Without them the whole line is marked.

Keep `text` to a few words, since it stands at the end of the line. In a field narrower than 672px it moves below the code. Screen readers hear it when the caret comes to the line. A line with several problems shows the first.

Give a problem a `fix` for a button that replaces the marked code with `value`, in one step that undo takes back. The `fix` event runs first, and `preventDefault()` leaves the code as it is, so a page can make a larger change itself.

<FileSource src="/framed/CodeEditor/CodeEditorProblems" />

## Search

[CodeFind](/components/CodeFind) is the whole bar to find and replace. For a search of your own, set `searchText`, and `matchCase` to tell uppercase from lowercase. Every match is marked, and the current one stands out: the first from the caret on. Bind to `matches` and `currentMatch` for the count.

<FileSource src="/framed/CodeEditor/CodeEditorSearch" />

| Method | Does |
| :--- | :--- |
| `nextMatch()`, `previousMatch()` | Goes to another match and brings it into view, around the ends |
| `replaceMatch(text)` | Replaces the current match and goes to the next |
| `replaceAllMatches(text)` | Replaces every match in one step that undo takes back, and returns how many |

The focus stays where it is with each of them. Nothing is replaced in a field that is `readonly` or `disabled`.

## Changed lines

Pass the text that was last saved to `savedValue` to mark what differs from it: a green edge at added lines, blue dashes at changed ones, and a short red bar where lines were removed. Typing a line back to what it was, or undoing it, takes its mark away. Leave `savedValue` out for a new file, or every line is green.

Bind to `changes` for a count, or for a "Save" that is off until something changed. Neighbouring lines are one change.

<FileSource src="/framed/CodeEditor/CodeEditorChanges" />

`nextChange()` and `previousChange()` focus the field, put the caret at a change and bring it into view, around the ends. F7 and Shift+F7 do the same in the field, and screen readers say what changed there. In your own words, set `changeDescription`.

To show the old lines too, use a [DiffViewer](/components/DiffViewer).

## Indent with Tab

Tab moves to the next field, as elsewhere on the page. Where the editor is the page, set `indentWithTab` to `true`: Tab then indents the selected lines and Shift+Tab outdents them. Escape, then Tab, leaves the field, and a line below the code says so. Set `leaveText` to `""` only if the page says it elsewhere.

Set `indent` to `"tabs"` to indent with tabs, and `tabSize` to the number of columns.

## Height

The field is `24rem` high, without the label and the text below, and scrolls. Set `height` to another CSS length, to `"100%"` to fill a parent that has a height, label and text included, or to `"auto"` to be as high as the code.

<CodeEditor labelText="Query" height="auto" value={"select region, count(*)\nfrom payments\ngroup by region"} />

## Read-only

Set `readonly` to `true` to keep the code from being changed. The reader can still move through it, select it and copy it.

<CodeEditor readonly labelText="regions.ts" height="auto" value={'// Generated from regions.yaml\nexport const REGIONS = ["eu-de", "us-south"];'} />

## Disabled

Set `disabled` to `true`, or use a disabled `fieldset`. The code loses its colors and its problems, and still scrolls. Prefer `readonly` for code that the reader should be able to copy.

<CodeEditor disabled labelText="Alert rule" height="6rem" value={'alert: LedgerPoolExhausted\nfor: 30s\nlabels:\n  severity: critical\n  team: payments'} />

## Long files

Only the lines in view are drawn and colored, but the browser lays out the whole text again with each key. Typing stays quick up to about 10,000 lines. Show a longer file with `readonly`.
