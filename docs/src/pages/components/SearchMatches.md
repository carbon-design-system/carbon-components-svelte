---
description: SearchMatches shows how many matches a search has in a text, a log or a tree, and goes to the previous and next one.
keywords: ["find", "match count", "previous", "next", "search in page"]
components: ["SearchMatches"]
---

<script>
  import { SearchMatches, Stack } from "carbon-components-svelte";
</script>

## Basic

Place `SearchMatches` after a [Search](/components/Search) and pass it the `ref` of the search as `field`. It does no searching: the page finds the matches, sets `count` and `position`, and moves to another match on `previous` and `next`.

In the field, <DocKbd label="Enter" /> goes to the next match and <DocKbd label="Shift" /> + <DocKbd label="Enter" /> to the previous one.

<FileSource src="/framed/SearchMatches/SearchMatchesBasic" />

## Count

Leave `count` `undefined` while the search is empty. The count is then empty too, and the buttons are disabled. Keep `SearchMatches` on the page rather than hiding it: screen readers announce a count that changes, but often miss one that appears together with its element.

| `count` | `position` | Shows |
| --- | --- | --- |
| `undefined` | Any | Nothing |
| `0` | Any | No matches |
| `17` | `0` | 17 matches |
| `17` | `3` | 3 of 17 |

Set `matchesText` to translate the count, and `previousText` and `nextText` for the buttons.

## In an action bar

In an [ActionBar](/components/ActionBar), `SearchMatches` takes the size of the bar, and its buttons are part of the bar's single tab stop. From the end of the text in the field, <DocKbd label="Right" /> goes to the buttons.

<FileSource src="/framed/SearchMatches/SearchMatchesActionBar" />

## Sizes

Set `size` to the `size` of the `Search` beside it.

<Stack gap={5}>
  <SearchMatches size="xs" count={17} position={3} />
  <SearchMatches size="sm" count={17} position={3} />
  <SearchMatches count={17} position={3} />
  <SearchMatches size="xl" count={17} position={3} />
</Stack>

## Usage

- [LogViewer](/components/LogViewer#search-and-levels) and [TreeView](/components/TreeView#search) find the matches themselves, and have methods for the previous and next one.
- To find and replace in a [CodeEditor](/components/CodeEditor), use [CodeFind](/components/CodeFind).
- To list the results of a search instead of marking them in place, use [SearchMenu](/components/SearchMenu).
