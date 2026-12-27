---
components: ["ColumnProfile"]
description: Column profile shows what a column of a table holds, as small bars and two short facts. Picking a bar filters the table.
keywords: ["data profiling", "facets", "summary"]
---

## In a data table

Import `ColumnProfile` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Put `ColumnProfile` in the `headerBelow` slot of a [DataTable](/components/DataTable), a row that stays with the column names. It reads the rows and the filters from the table. Picking a bar filters the table, and picking it again removes the filter.

Dark bars show the rows that the filters of the other columns leave. A column keeps all of its own bars, so another value is one click away.

<FileSource src="/framed/ColumnProfile/ColumnProfileTable" />

Set `persistent` on `TableFilters` so that the first filter doesn't move the table. Set a `width` on each header: a profile takes the width of its column and cuts longer text.

## Values

The type comes from the values in the column.

| Values | Bars | First fact |
| :--- | :--- | :--- |
| Numbers | Up to 12 ranges with round edges, or one for each of a few whole numbers | Lowest to highest |
| Dates (`Date` or ISO text) | Months, quarters, half years, or years | First to last month |
| Text, `true` and `false` | The 7 most common values, and one for the others | The most common value and its share |
| All different, such as an order number | None | "All different" |

Rows without a value have a striped bar at the end. A header's `display` or `format` writes the values.

## Counts from a server

Set `profile` when the table has only one page of the rows. Each bar has the `filter` to apply, its `total` without filters, and the `count` that the filters of the other columns leave. Load the profiles of all columns in one request.

```js
const profile = {
  type: "text",
  total: 48000,
  missing: 0,
  distinct: 4,
  bars: [
    {
      filter: { key: "status", op: "eq", values: ["Delivered"] },
      total: 30100,
      count: 1200,
    },
    // …
  ],
};
```

For numbers and dates, set `extent` to the lowest and highest value. A range filter includes both of its ends, so end each one before the next starts, and set `range` to the round edges to show.

## Outside a table

Pass `rows` and `filters`, and set the filter yourself in `on:select`. Its `detail` is the filter for the column, or `null` when the bar was picked already.

```svelte
<ColumnProfile
  header={{ key: "status", value: "Status" }}
  {rows}
  {filters}
  on:select={({ detail }) => {
    filters = detail ? [detail] : [];
  }}
/>
```

## Accessibility

Each column is one tab stop. Left Arrow and Right Arrow move between its bars, Home and End go to the first and last, and Enter or Space picks. A bar has a name such as "Delivered, 75 of 75 rows". Use `translateWithId` to change the texts, or to say "orders" in place of "rows".
