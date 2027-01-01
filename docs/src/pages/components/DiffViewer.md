---
description: DiffViewer compares two versions of a text line by line, folds what stayed the same, and says when a file was renamed or added.
keywords: ["diff", "compare", "patch", "code review", "changes", "version history"]
---

<script>
  import { Checkbox, DiffViewer } from "carbon-components-svelte";

  const before = `# Connection pool of ledger-writer
pool:
  size: 20
  idle: 3
  timeout: 5s
  retry:
    attempts: 3
    backoff: 200ms

metrics:
  enabled: true
  interval: 30s
  labels:
    - service
    - region

logging:
  level: info
  format: json
`;
  const after = before
    .replace("size: 20", "size: 40")
    .replace("    backoff: 200ms\n", "    backoff: 200ms\n    jitter: true\n")
    .replace("level: info", "level: warn");

  const longBefore = Array.from(
    { length: 4_000 },
    (_, i) => `export const region${i + 1} = { zone: ${i % 3}, writers: 20 };`,
  ).join("\n");
  const longAfter = longBefore.replace(
    /(region\d*50 = .*)writers: 20/g,
    "$1writers: 40",
  );
</script>

## Basic

Set `oldText` and `newText` to the text before and after the change, and `fileName` to name it. Folders in the name are quiet, so the file stands out. A line that was added or removed has a sign, a tint and a line at its edge. The words that differ have a stronger tint.

To let users decide between two versions that both changed, use a [MergeView](/components/MergeView).

Lines further than three from a change are folded. The button says how many there are, and what the next line belongs to, such as a class and a method.

<DiffViewer fileName="config/pool.yaml" oldText={before} newText={after} />

Screen readers get "Added line 9" or "Removed line 3" before the line. It isn't part of copied text, and neither are the numbers and signs. The counts in the header are read as "4 added, 2 removed". Set `lineDescription` and `countText` to translate them.

## Syntax highlighting

Set `highlight` to a function that returns tokens for a language, such as `tokenize` from `carbon-components-svelte/syntax`, and `language` to the language. Load `css/syntax.css` and `css/syntax-tokens.css` for the colors.

<FileSource src="/framed/DiffViewer/DiffViewerHighlight" />

## New and deleted files

Leave out `oldText` for a new file and `newText` for a deleted one. The header says it once, so the lines have no tint.

<DiffViewer fileName="scripts/restart.sh" newText={"#!/bin/sh\nset -eu\nsystemctl restart ledger-pool\n"} />

## Renamed files

Set `previousFileName` for a file that was renamed. If its text is the same, the header is all there is.

<DiffViewer previousFileName="docs/pool.md" fileName="docs/ledger-pool.md" oldText={before} newText={before} />

## Changes outside the lines

Other line endings, a final newline that was added or removed, and a binary file say so in the header. Set `noteText` to translate these.

<DiffViewer fileName="docs/runbook.md" oldText={"one\r\ntwo\r\n"} newText={"one\ntwo\n"} />

Set `note` for what the texts don't tell, such as the sizes of a binary file or a changed permission.

<DiffViewer fileName="lib/simulator.jar" note="Binary, 4.1 MB → 4.3 MB" />

Two equal texts show `emptyText`.

<DiffViewer fileName="gradle.properties" oldText="jvm=21" newText="jvm=21" />

## Whole file

Set `contextLines` to change how many lines stay around a change, or to `Infinity` to show the whole file. For a file with thousands of lines, set [`maxHeight`](#long-diffs) too.

<DiffViewer fileName="config/pool.yaml" oldText={before} newText={after} contextLines={Infinity} />

## Wrap long lines

Long lines scroll sideways. Set `wrapText` to `true` to wrap them. In a diff narrower than 672px they always wrap, and only the number after the change stays.

<DiffViewer fileName="NOTICE" wrapText oldText="The connection pool is sized for the number of writers that a region runs at most, plus one for the migration job, plus one spare for an operator who has to look at the database while it is busy." newText="The connection pool is sized for the number of writers that a region runs at most, plus two for the migration jobs, plus one spare for an operator who has to look at the database while it is busy." />

## Side by side

Set `sideBySide` to `true` to show the text before the change on the left and the text after it on the right. A changed line stands beside the one it became, and long lines wrap. Selecting text on one side copies that side only.

A diff narrower than 1056px is one column, so hide a control for `sideBySide` there. The diff is a container for container queries. A new or a deleted file is always one column, and so is a file with a single change of more than 9,000 lines.

<FileSource src="/framed/DiffViewer/DiffViewerSideBySide" />

## Details below a line

Set `details` to what belongs to a line, such as comments or an open form, and use the `details` slot to show each one below its line. An item is an object of your own with the `side` and the `number` of the line: `"new"` for the text after the change, `"old"` for the text before it. Side by side, it stands below its own half.

<FileSource src="/framed/DiffViewer/DiffViewerDetails" />

Give each item an `id`, so a form keeps what was typed when other items come or go. To close an item, take it out of the array. If it had the focus, the line above it gets it.

A line with details is never folded: a fold opens around it and stays open. An item whose line isn't in the text isn't shown. Selecting code leaves the details out of the copy.

Screen readers get each one as a group with the name of its line, such as "Added line 7", or "Line 7" for an unchanged one. Set `detailsLabel` to say more, such as "2 comments on line 7", or to translate it.

## Going to the next change

A diff with more than one change has two buttons in its header, to the previous and the next one. F7 and Shift+F7 do the same while focus is in the diff. After the last change comes the first. Focus goes to the first line of the change, so a screen reader reads it.

The header stays in view while its lines scroll, below the UI Shell `Header` and the [sticky](/sticky) bars of the page. With several files on a page, each header takes the place of the one before.

## Long diffs

Set `maxHeight` to limit the height of the lines, which then scroll below the header. A shorter diff stays as high as its lines.

Set it for every diff that can get long. Above 1,000 lines, counted with the folds that are open, only the lines near the ones in view are in the page, so a diff of 10,000 lines shows as fast as a short one. Without `maxHeight`, all of them are.

<DiffViewer fileName="src/regions.ts" oldText={longBefore} newText={longAfter} contextLines={Infinity} maxHeight="20rem" />

The buttons and F7 go to any change, and copying a selection gives all of its lines. What is in `details` stays in the page, with what was typed in it. But above 1,000 lines:

- The search of the browser finds only the lines near the ones in view.
- "Select all" and printing leave out the other lines.
- A screen reader reads on as the lines scroll, and not past the ones in the page.

## Actions

Use the `actions` slot for controls at the end of the header.

<DiffViewer fileName="config/pool.yaml" oldText={before} newText={after}>
  <Checkbox slot="actions" labelText="Viewed" />
</DiffViewer>
