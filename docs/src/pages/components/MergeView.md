---
components: ["MergeView"]
description: MergeView shows two versions of a text merged into one, and lets users decide the lines that both versions changed.
keywords: ["merge", "conflict", "three-way merge", "resolve", "diff3", "git"]
---

## Basic

Use `MergeView` when two people, or a person and a release, changed one text, such as a settings file, and someone has to decide what stays. To only show what changed between two versions, use a [DiffViewer](/components/DiffViewer).

Set `base` to the text both versions started from, and `current` and `incoming` to the versions, each with its `name`. The view shows the merged text. A change that only one version made is already in it, marked with the name. Where both changed the same lines, a conflict stands in the text: the lines before the change, then each version with "Use". "Edit" starts an editor with both versions, for lines that are neither.

Bind `result` to the merged text and `openCount` to the number of conflicts left to decide. **Save only when `openCount` is 0**: until then `result` has the lines of `base` in the place of an open conflict, and never markers such as `<<<<<<<`.

<FileSource src="/framed/MergeView/MergeView" />

The buttons in the header go to the previous and the next open conflict. F7 and Shift+F7 do the same from anywhere in the view. "Undo" opens a conflict again, and so does editing your own text until you press "Use" or "Cancel".

Unchanged lines far from a change are folded, as in a `DiffViewer`. Set `contextLines` to show more or fewer of them. Of a change with more than 200 lines, only the first 100 show at first.

## Syntax highlighting

Set `highlight` to a function that returns tokens for a language, such as `tokenize` from `carbon-components-svelte/syntax`, and `language` to the language. Load `css/syntax.css` and `css/syntax-tokens.css` for the colors.

```svelte
<script>
  import { MergeView } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax.css";
  import "carbon-components-svelte/css/syntax-tokens.css";
</script>

<MergeView highlight={tokenize} language="yaml" {base} {current} {incoming} />
```

## When a version changes meanwhile

Someone can save a newer version while the user decides. Don't put it in place under their hands: say that there is one, and let them take it with a button. When a text changes, the view keeps each choice whose conflict stayed the same, and opens the others again. What the user typed for a conflict stays too, as long as the lines of `base` are the same.

<FileSource src="/framed/MergeView/MergeViewNewer" />

## Merge without a view

`mergeTexts` merges the same way, also on a server. Use it to ask the user only when there is something to decide.

```js
import { mergeTexts } from "carbon-components-svelte";

const { result, conflicts } = mergeTexts(base, current, incoming);

if (conflicts.length === 0) save(result);
```

Each conflict has the `line` in `result` where it starts, and the lines of `base`, `current` and `incoming`.

## What is a conflict

The texts are merged by line, as git does it. Changes of neighboring lines are one conflict, because they touch. The same change in both versions isn't a conflict, and is marked "Both".

Unlike in git, line endings never make a conflict, and the view doesn't show them. The result keeps the endings of `current`. Lines from `incoming`, and those the user typed, get the one that most lines of `current` have. If only one version added or removed the line break at the end, the result has that change.
