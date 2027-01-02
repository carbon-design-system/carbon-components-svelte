---
components: ["FilterPanel", "AppliedFilters", "FilterFlyout"]
description: Filters beside a list, each with the number of results it leaves. On a phone, they fill the screen.
keywords: ["facets", "faceted search", "refine"]
---

## Basic

Describe each group in `facets`, and bind `filters`. The filters have the format of [DataTable](/components/DataTable#by-column)'s `filters`, so one list drives the panel, the tags and the table.

`facetCounts` counts the results of each option. `AppliedFilters` names the filters above the list, and a press on a tag removes one.

<FileSource src="/framed/FilterPanel/FilterPanelBasic" />

A number is what people get when they choose that option. It follows the filters of the other groups, not those of its own. An option without results is gray, keeps its place and can still be chosen, so nothing moves under the pointer.

Is there a search field above the list? Then the tags can stand [in the field](/components/Search#tags-in-the-field) and need no row of their own.

## Groups

| `type` | Shows | Filter |
| :--- | :--- | :--- |
| `"list"` | A check box for each option | `eq` with every checked value |
| `"radio"` | Radio buttons, with "Any" first | `eq` with one value |
| `"number"` | From and To, below a bar for each step in `edges` | `gte`, `lte` or `between` |
| `"date"` | From and To, with a calendar | The same, with days such as `"2026-12-18"` |
| `"tree"` | Options below other options | `eq` with the lowest values |

A list with more than ten options shows the first six, a field to find one, and "Show all". Checked options always show. For records with several values, set `match` to `"all"`, so that each choice narrows the list.

<FileSource src="/framed/FilterPanel/FilterPanelGroups" />

Wrap the facets in `defineFacets` in TypeScript, which keeps each `type` as its literal. To read the options from your records, leave out `options` and pass the facets to `deriveFacetOptions` once.

### A group that depends on another

Set `showWhen` to show a group only when it helps. A group with a filter stays, so that no filter is out of reach.

<FileSource src="/framed/FilterPanel/FilterPanelDependent" />

## Small screens

Put the panel in a `FilterFlyout`. Below `breakpoint` the filters open over the page, with a button that says how many results wait. Bind `flyout` to know when the page needs a button to open them. Name the results with `resultsText`.

<FileSource src="/framed/FilterPanel/FilterPanelFlyout" />

## As text

People who come every day type faster than they click. Bind the same `filters` to a [TokenSearch](/components/TokenSearch#with-a-panel) for a field where `status:held amount:50..` does what the panel does.

## Nothing found

Three filters can leave nothing, though any two of them find something. Show an [EmptyState](/components/EmptyState#ways-out-of-too-many-filters) in place of the list, with the filters to leave out. Pass the facets to `relaxFilters`.

```js
const ways = relaxFilters(records, facets, filters);
// [{ removed: [{ key: "sent", … }], filters: […], count: 2 }]
```

## Slow answers

A choice filters the list at once. Set `mode` to `"batch"` when an answer takes more than a second. Then the choices wait for Apply, and several of them are one request. Bind `draft` to count with the choices that wait.

<FileSource src="/framed/FilterPanel/FilterPanelBatch" />

A server can count too. Pass its numbers by facet and value, such as `{ status: { settled: 1204, held: 3 } }`. The bars of a number go by the start of each step.

## Failed requests

When a request fails, keep the rows of the last answer and say so above them. The choices stay in the panel, so "Try again" sends the same ones. Pass no `resultCount` until an answer comes, as the old number doesn't belong to the new choices. Here the first answer fails.

<FileSource src="/framed/FilterPanel/FilterPanelFailed" />

## Filters in the address

`filtersToSearchParams` writes the filters as query parameters, and `filtersFromSearchParams` reads them. Pass `prefix` when other parameters share the address. A value that no option has, such as a bank from an old link, stays in the panel until someone removes it.

<FileSource src="/framed/FilterPanel/FilterPanelAddress" />

Both work on a server, as do `facetCounts` and `filterRecords`, so the first page can arrive filtered.

## Usage

| Do | Why |
| :--- | :--- |
| Use a panel for lists people narrow step by step, such as a catalog or a log | The counts show what is there. For a table with one or two filters, a [column menu](/components/DataTable#from-the-column-menu) takes no space |
| Put the group people use most first | Few people scroll the panel |
| Sort options by meaning or by their number in all records, and keep that order | A list that sorts itself after each choice moves the next option |
| Show the number of results above the list | People check it after each choice |

A filter the panel can't edit, such as one with `negated`, shows as a tag in its group.

## Accessibility

- Each group has the name of its facet. The number is part of the option's name, such as "Rejected 23".
- The panel announces the number of results 0.8 seconds after the last choice.
- "Clear" moves the focus to the first control of its group, and a removed tag to the next one.

| Key | Action |
| :--- | :--- |
| <DocKbd label="Tab" /> | Moves to the next option, field or button |
| <DocKbd label="Space" /> | Checks an option |
| <DocKbd label="Arrow keys" /> | Move in radio buttons, a tree and the calendar |
| <DocKbd label="Escape" /> | Closes the flyout, and returns the focus to the button that opened it |
