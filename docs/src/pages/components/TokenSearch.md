---
components: ["TokenSearch"]
description: A search field that reads filters such as status:held in its text, and suggests their names and values.
keywords: ["query", "filter", "facets", "qualifier", "advanced search"]
---

## Basic

Describe what people can filter by in `facets`, in the format of [FilterPanel](/components/FilterPanel). Bind `filters`, and `query` for the words that are no filter.

With `counts` and `resultCount`, each value shows its number of results, and a sentence below the field says how the text was read.

<FileSource src="/framed/TokenSearch/TokenSearchBasic" />

## Syntax

| Text | Finds |
| :--- | :--- |
| `status:held` | One value. Case and accents don't matter, and a dash stands for a space |
| `status:held,rejected` | One value or the other |
| `status:held to:elbe` | Both |
| `-status:held` | Everything else |
| `amount:10..50`, `amount:10..`, `amount:..50` | A range of numbers |
| `sent:2026-12-01..2026-12-18` | A range of days |
| `sent:@today`, `sent:@today-7d..` | Days from today, back by days `d`, weeks `w`, months `m` or years `y` |
| `"status:held"` | The words themselves |

The name of a filter is its `key`, and a value is its label.

A part that isn't understood never filters. It gets a line below it once the caret leaves it, and the field says what is wrong and offers a correction. The other parts still filter. An unknown name that is close to no filter, as in `Re: invoice 12`, is text.

In a [flush ActionBar](/components/ActionBar#flush), the menu of the field shows this in place of the line below it. A suggestion for the word being typed comes first. <DocKbd label="Tab" /> takes the first option once something is typed, or the chosen one, and <DocKbd label="Esc" /> closes the menu.

## With a panel

The text is a second view of the same filters, for people who come every day. Bind one `filters` to the field and to a [FilterPanel](/components/FilterPanel), and each follows the other. A filter that has no facet isn't in the text, and stays.

<FileSource src="/framed/TokenSearch/TokenSearchPanel" />

## On a server

`filtersFromText` reads a text without the field, as from an address, and `filtersToText` writes one.

```js
import { filtersFromText, filtersToText } from "carbon-components-svelte";

const { filters, query } = filtersFromText(facets, "status:held printer");
// [{ key: "status", op: "eq", values: ["held"] }], "printer"

filtersToText(facets, filters, query); // "status:held printer"
```

Pass `now` to `filtersFromText` when the day of the server isn't the day of the reader.

## Usage

| Do | Why |
| :--- | :--- |
| Offer the text beside a panel or a [column menu](/components/DataTable#from-the-column-menu), not in place of them | Nobody has to learn the names to filter |
| Use short names for `key`, in the language of the page | People type them |
| Name a filter in the placeholder, such as "Payment, or status:held" | It shows that filters go here |
| Use [Search](/components/Search) when people only type words | It has no list in the way |

## Accessibility

- The field is a combobox. The list below it has the name of the filter whose values it shows.
- What is wrong, or how the text was read, describes the field. A screen reader also hears it 0.8 seconds after the last change.
- The text stays the browser's own, so undo, selection and input methods work.
- Text and list read from left to right in the field, also on a page that reads from right to left.

| Key | Action |
| :--- | :--- |
| <DocKbd label="↓" /> <DocKbd label="↑" /> | Opens the list, and moves in it |
| <DocKbd label="Tab" /> | Takes the first suggestion, or the chosen one, once letters of it are typed. Otherwise leaves the field |
| <DocKbd label="Enter" /> | Takes the chosen suggestion. Without one, closes the list and searches |
| <DocKbd label="Escape" /> | Closes the list. Without a list, empties the field |
