---
components: ["ChangeCount"]
description: Change count shows how many lines a change adds and removes, beside a file, a commit or a pull request.
---

<script>
  import {
    ChangeCount,
    StructuredList,
    StructuredListBody,
    StructuredListCell,
    StructuredListRow,
  } from "carbon-components-svelte";
</script>

## Basic

Set `added` and `removed` to the number of lines. The count has the size of the text around it.

Screen readers hear "3 added, 2 removed". The signs carry the meaning, and the colors only help. The count reads from left to right in every language.

<ChangeCount added={3} removed={2} />

## One side

A side with no lines isn't shown.

<ChangeCount added={31} />

## Large changes

Every digit is shown, with separators, so the number can be compared with the one in a review.

<ChangeCount added={1204} removed={318} />

## No lines changed

When both sides are 0, the default slot is shown. Use it to say why, such as "Renamed" for a file that only moved.

<ChangeCount>Renamed</ChangeCount>

## In a list

Set `alignColumns` to give each side a column of its own, with room for four digits. The largest change is found by looking down.

<StructuredList condensed flush aria-label="Changed files">
  <StructuredListBody>
    <StructuredListRow>
      <StructuredListCell>pgpool.go</StructuredListCell>
      <StructuredListCell style="text-align: end"><ChangeCount alignColumns added={31} /></StructuredListCell>
    </StructuredListRow>
    <StructuredListRow>
      <StructuredListCell>store.go</StructuredListCell>
      <StructuredListCell style="text-align: end"><ChangeCount alignColumns added={2} removed={2} /></StructuredListCell>
    </StructuredListRow>
    <StructuredListRow>
      <StructuredListCell>go.sum</StructuredListCell>
      <StructuredListCell style="text-align: end"><ChangeCount alignColumns added={1204} removed={318} /></StructuredListCell>
    </StructuredListRow>
    <StructuredListRow>
      <StructuredListCell>logo.png</StructuredListCell>
      <StructuredListCell style="text-align: end"><ChangeCount alignColumns>Binary</ChangeCount></StructuredListCell>
    </StructuredListRow>
  </StructuredListBody>
</StructuredList>

## Custom text

Use `countText` to translate what screen readers hear. It receives both numbers.

<ChangeCount
  added={3}
  removed={2}
  countText={(added, removed) => `${added} hinzugefügt, ${removed} entfernt`}
/>
