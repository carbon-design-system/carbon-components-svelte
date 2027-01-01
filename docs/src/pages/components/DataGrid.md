---
components: ["DataGrid", "DataGridSummary"]
description: Data grids show values in rows and columns that people move through, select as a range, copy and edit, like a spreadsheet. Use one for large sets of cells that people compare.
keywords: ["spreadsheet", "cells", "copy", "paste", "edit", "totals", "sort", "column groups", "sum", "average", "lazy", "server", "resize"]
---

<script>
  import { Box, DataGrid, Stack } from "carbon-components-svelte";

  const columns = [
    { key: "service", title: "Service", width: 180 },
    { key: "region", title: "Region", width: 130 },
    {
      key: "requests",
      title: "Requests",
      width: 130,
      columnAlign: "end",
      format: (value) => value.toLocaleString("en-US"),
    },
    { key: "latency", title: "p95 latency (ms)", width: 150, columnAlign: "end" },
    {
      key: "errors",
      title: "Error rate",
      width: 120,
      columnAlign: "end",
      format: (value) => `${value}%`,
    },
    { key: "owner", title: "Owner", width: 160, grow: true },
  ];

  const rows = [
    { service: "billing-api", region: "us-south", requests: 1284300, latency: 182, errors: 0.4, owner: "Payments" },
    { service: "checkout", region: "us-south", requests: 934120, latency: 240, errors: 1.1, owner: "Commerce" },
    { service: "identity", region: "eu-de", requests: 2210450, latency: 96, errors: 0.1, owner: "Platform" },
    { service: "inventory", region: "eu-de", requests: 402880, latency: 310, errors: 2.3, owner: "Commerce" },
    { service: "notifications", region: "us-east", requests: 688200, latency: 128, errors: 0.6, owner: "Engagement" },
    { service: "search", region: "us-east", requests: 3120040, latency: 74, errors: 0.2, owner: "Discovery" },
    { service: "shipping", region: "jp-tok", requests: 255610, latency: 205, errors: 0.9, owner: "Fulfillment" },
    { service: "webhooks", region: "au-syd", requests: 118930, latency: 150, errors: 0.5, owner: "Platform" },
  ];

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const spendColumns = [
    { key: "service", title: "Service", width: 150 },
    ...months.map((month) => ({
      key: month,
      title: month,
      width: 96,
      columnAlign: "end",
      format: (value) => `$${value.toLocaleString("en-US")}`,
    })),
  ];

  const spendRows = rows.map((row, i) => ({
    service: row.service,
    ...Object.fromEntries(
      months.map((month, j) => [month, 1200 + ((i * 317 + j * 89) % 2400)]),
    ),
  }));

  const spendTotal = {
    service: "Total",
    ...Object.fromEntries(
      months.map((month) => [
        month,
        spendRows.reduce((sum, row) => sum + row[month], 0),
      ]),
    ),
  };
</script>

## Basic

Pass `columns` and `rows`. A cell shows `row[column.key]`, so a row needs no id. Name the grid with `labelText`. The grid never writes to a row: to let people edit, see [Editing](#editing).

Give each column a `width` in pixels, or leave it at `defaultColumnWidth`. The grid paints only the cells in view, so it places each one from the widths instead of measuring. Set `grow` on a column to let it take the width the others leave. `maxHeight` caps how tall the grid grows before it scrolls.

Press <DocKbd label="Tab" /> to enter the grid, once. The arrow keys move one cell. <DocKbd label="Home" /> and <DocKbd label="End" /> go to the ends of the row, and with <DocKbd label="Ctrl" /> to the first and last cell. <DocKbd label="PageUp" /> and <DocKbd label="PageDown" /> move a screen of rows, and with <DocKbd label="Alt" /> a screen of columns. <DocKbd label="Tab" /> again leaves the grid, and returns to the same cell.

<DataGrid labelText="Service traffic" {columns} {rows} />

## Large data

The grid paints only the rows and columns in view, so 500,000 cells cost about as much as 500. Keep `rows` a plain array: the grid reads it and never copies it. `aria-rowcount` and `aria-colcount` still report the whole grid, and each painted cell reports its own `aria-rowindex` and `aria-colindex`.

Browsers can't lay out an element taller than 17 to 33 million pixels. Past about 465,000 rows at 32px, the grid shortens the scrollbar: a drag of it goes further, and the wheel and the keys move as far as in any other grid.

The cell you moved to stays painted even when you scroll away from it, so focus is never lost to the page.

<FileSource src="/framed/DataGrid/DataGridLarge" />

## Load rows as people scroll

Set `totalRows` when `rows` holds only some of them. The scrollbar has its true length from the start, and a row that isn't there yet keeps its number and its height, with a block where each value will be. The grid dispatches `rows:request` with the first and last missing row in view, and one screen more on each side.

`createRowSource` turns those requests into pages. It waits for the scroll to settle, so a drag through 100,000 rows asks for the pages where it stops, and it aborts pages that leave the view. Your function gets a range, with `end` exclusive, and an abort `signal`. It returns the rows, or `{ items, total }` when the server also says how many there are.

<FileSource src="/framed/DataGrid/DataGridRowSource" />

People can move to a row before it loads, and its value is announced when it does. A copy, a paste or a clear that covers a missing row does nothing and says so, since a copy with holes would look complete. The `copy` event has `missing: true` then, so you can offer a download from the server.

| Do | Why |
| :--- | :--- |
| Sort and filter on the server, then call `source.refresh()` | The grid has only some of the rows. |
| When `$source.failed` is `true`, show an [InlineNotification](/components/InlineNotification) with a button that calls `source.retry()` | `rowsFailed` only stops the motion of the blocks. |
| Write edits with `source.update((rows) => applyDataGridChange(rows, detail))` | The source holds the rows. |
| Set `hasMore` when the number of rows isn't known | Three placeholders follow the last row. `createPagedSource` fits this, with `loadMore` as the handler. |

## Frozen

Set `frozenRows` and `frozenColumns` to keep the leading rows and columns in view while the rest scrolls. They sit under the column headers and beside the row headers. A frozen cell is opaque and a divider marks its edge.

Moving to a frozen cell with <DocKbd label="Home" /> or <DocKbd label="Ctrl" /> + <DocKbd label="Home" /> also scrolls the grid back to the start. A cell that scrolls into view never lands under a frozen row or column.

<DataGrid
  labelText="Monthly spend by service"
  columns={spendColumns}
  rows={spendRows}
  frozenColumns={1}
  frozenRows={1}
  maxHeight={280}
/>

## Column widths

Set `resizable` to let people change the width of a column. Drag the end of its header, or double click it to fit the column to its longest text. From the first row, <DocKbd label="ArrowUp" /> moves to the handle, past the sort button if there is one. There, <DocKbd label="ArrowLeft" /> and <DocKbd label="ArrowRight" /> change the width, by more with <DocKbd label="Shift" />, and <DocKbd label="Enter" /> fits it.

Bind `columnWidths` to save the widths, and set it to `{}` for the columns' own widths. Set `columnResizable` on a column to override `resizable`. No column gets narrower than 64px.

<DataGrid
  labelText="Service traffic, with columns to resize"
  resizable
  {columns}
  {rows}
/>

## Column groups

Set the same `group` on neighboring columns to put one heading above them, as in [DataTable](/components/DataTable#column-groups). The name stays in view while its columns scroll, and a click on it selects them all. A group that runs past the frozen columns gets a heading on each side.

<FileSource src="/framed/DataGrid/DataGridHeaders" />

## Sorting

Set `sortable` on a column to add a sort button to its header. A click on the name still selects the column. From the first row, <DocKbd label="ArrowUp" /> moves to the button, <DocKbd label="ArrowLeft" /> and <DocKbd label="ArrowRight" /> to the next one, and <DocKbd label="ArrowDown" /> back to the cells.

The grid doesn't reorder `rows`, since a cell's address is its place in them. Bind `sortKey` and `sortDirection` and sort the rows yourself, as the example above does, or handle `sort` to ask a server. Call `event.preventDefault()` to leave the sort as it is.

## Selection

Select a range by holding <DocKbd label="Shift" /> and pressing an arrow key, or by dragging across cells. Dragging past the edge of the grid scrolls it. A selected cell has `aria-selected="true"`, and a rectangle marks the edge of the range, so the selection shows in forced colors too.

Click a column header or a row header to select the whole column or row. <DocKbd label="Ctrl" /> + <DocKbd label="Space" /> selects the column of the active cell, <DocKbd label="Shift" /> + <DocKbd label="Space" /> its row, and <DocKbd label="Ctrl" /> + <DocKbd label="A" /> every cell. <DocKbd label="Escape" /> clears the selection.

Bind `activeCell` and `selection` to read them. A selection is `null` while it covers one cell. To follow them without a binding, listen for `active-cell:change` and `selection:change`, which fire once after each change.

<FileSource src="/framed/DataGrid/DataGridSelection" />

## Selection summary

Put a `DataGridSummary` under the grid to show the average, count and sum of the selected numbers, as a spreadsheet does. Pass it the same `columns`, `rows` and `selection`. With nothing selected, it shows the number of rows.

It leaves out a figure that would be wrong or mean nothing. Numbers with different `format` functions, such as dollars and percent, are only counted. Set `summary` on a column to say what its numbers allow: a percent has an average but no sum, so use `["average"]`. While a selected row isn't in `rows`, it says so in place of the figures.

Set `figures` to choose the figures and their order. To use the numbers elsewhere, `summarizeDataGrid(rows, columns, selection)` returns them. The grid already announces the size of the selection, so the bar isn't announced. To add the sum to the announcement, set `selectionDescription`.

<FileSource src="/framed/DataGrid/DataGridSummary" />

## Copy and paste

<DocKbd label="Ctrl" /> + <DocKbd label="C" /> copies the selection, or the active cell, as tab-separated text and as an HTML table. Spreadsheets paste either one with its cells in place. The `copy` event fires first, with the matrix, and `preventDefault` cancels the copy.

A paste hands the cells to you. The grid parses the clipboard's tab-separated text into a matrix, picks the range it would cover from the top left of the selection, and dispatches `paste` with `matrix`, `range`, and `truncated`. It does not write anything: apply the values to `rows` yourself, or pass `rows`, `columns` and the event's `detail` to `applyDataGridPaste`, which returns new rows. Its optional fourth argument turns pasted text into a value, such as a number. One pasted value over a larger selection fills the whole selection.

If you do not call `preventDefault`, the pasted range becomes the selection, as in a spreadsheet. Call it to reject a paste, and the selection stays put.

| Do | Why |
| :--- | :--- |
| Write the values in the `paste` handler with `applyDataGridPaste` and reassign `rows` | The grid reads `rows` and never changes it. |
| Call `event.preventDefault()` to reject a paste | The selection stays and nothing is announced as pasted. |
| Check `detail.truncated` | The block ran past the last row or column, and `range` is cut to fit. |
| Use `editable` columns and `change` instead when people also type | One handler then takes typed, pasted, cut and cleared cells. |

<FileSource src="/framed/DataGrid/DataGridPaste" />

## Editing

Set `editable` on a column to let people type in its cells, or pass a function to decide for each row. Typing replaces the value. <DocKbd label="Enter" />, <DocKbd label="F2" /> or a double click opens it. <DocKbd label="Enter" /> saves and moves down, <DocKbd label="Tab" /> saves and moves across, and <DocKbd label="Shift" /> with either goes back. <DocKbd label="Escape" /> leaves the value as it was. <DocKbd label="Delete" /> clears the selected cells, and <DocKbd label="Ctrl" /> + <DocKbd label="X" /> cuts them.

Every edit is one `change` event, whether it types in one cell or pastes over a thousand. The grid doesn't write the values to `rows`: pass them and the event's `detail` to `applyDataGridChange`, which returns new rows, and reassign `rows`. Each entry in `changes` has its `previous` value, so an undo is the same call with the values swapped. To save on a server, check there which rows and columns the user may edit before you pass their `changes` to it. Call `event.preventDefault()` to refuse a paste.

A typed value is text. Set `parse` on a column to turn it into a number or a date. Return `undefined` or `NaN` for text the column can't take: the cell stays open, marked as invalid, and `invalidText` says why. A paste leaves those cells and the ones that aren't editable as they were, and `refused` counts them.

<FileSource src="/framed/DataGrid/DataGridEditing" />

### Save changes together

Set `changes` to `{}` and bind it, and the grid writes each edit there, by row `id` and column key. `rows` keep their saved values, and a changed cell shows the new one with a mark in its corner. A value that is the saved one again is no longer a change. Rows need an `id`.

To save, merge the two with `rows.map((row) => ({ ...row, ...changes[row.id] }))`, then set `changes` to `{}`, which also discards them. Count a `footerRow` from the merged rows, and pass `changes` to `DataGridSummary`. The grid makes a new object for each edit, so the one from before is an undo.

The `change` event comes first. Call `event.preventDefault()` to keep an edit out of `changes`, and don't use `applyDataGridChange` with it. The changes of rows that haven't loaded stay, so send `changes` to the server when the grid doesn't have all the rows.

<FileSource src="/framed/DataGrid/DataGridChanges" />

## Footer row

Set `footerRow` to a row of totals to keep it at the bottom while the body scrolls. Each value goes through its column's `format`. The grid doesn't add anything up. People can't select, copy or edit the footer row, and a column it has no value for stays blank.

<DataGrid
  labelText="Monthly spend by service, with totals"
  columns={spendColumns}
  rows={spendRows}
  footerRow={spendTotal}
  frozenColumns={1}
  maxHeight={240}
/>

## Cells

### Format

Set `format` on a column to turn a value into the text a cell shows and copies, and `columnAlign` to `"end"` for numbers. `columnAlign` is logical, so `"end"` is the left edge in a right-to-left page.

An empty value, or a `format` that returns `""`, shows an em dash. A screen reader reads it as `emptyCellDescription` ("None"), and a copy gives an empty string.

A number too long for its column shows as `###`, since a cut 128,456,789 would read as 128,456. Set `resizable` so people can widen the column. The full number shows on hover, and a screen reader reads it. Other text ends in an ellipsis.

### Custom content

Use the `cell` slot to draw a cell yourself. The grid copies the text from `format` or the raw value, not from the slot. Use the `cellHeader` slot for the text of a column header. Put no button or link in it: the arrow keys go to the cells, not to a header.

A link or a button in a cell leaves the tab order, so the grid stays one tab stop. Press <DocKbd label="Enter" /> or <DocKbd label="F2" /> on the cell to move into its first control, and <DocKbd label="Escape" /> to return to the cell. A control in a cell keeps its own keys: the arrow keys move the grid only when the cell itself has focus.

<FileSource src="/framed/DataGrid/DataGridCells" />

## Sizes

Set `size` to control the row height: `"compact"` (24px), `"short"` (32px), `"medium"` (40px), `"default"` (48px), or `"tall"` (64px). The default is `"short"`. Every row has the same height, which is how the grid knows where each one sits.

<Stack gap={6}>
  <DataGrid labelText="Compact" size="compact" {columns} rows={rows.slice(0, 3)} />
  <DataGrid labelText="Tall" size="tall" {columns} rows={rows.slice(0, 3)} />
</Stack>

## Empty

With no rows, the grid shows `emptyText` ("No rows") in one cell under the headers, and that cell takes the tab stop. Say why the grid is empty and what to do next, or use the `empty` slot for a link or a button. As in any cell, <DocKbd label="Enter" /> moves into the control. <DocKbd label="ArrowUp" /> moves to the first column that sorts or resizes.

<DataGrid labelText="Service traffic" {columns} rows={[]} emptyText="No services match the filter. Clear it to see all services." />

## Row headers

Set `rowHeaders` to `false` to remove the column of row numbers. Use `rowHeaderText` to number rows another way, such as a record id.

<DataGrid
  labelText="Service traffic"
  {columns}
  rows={rows.slice(0, 4)}
  rowHeaders={false}
/>

## Right to left

The grid follows the page's direction. Column 1 sits at the right, the frozen columns stick to the right, and <DocKbd label="ArrowLeft" /> moves to the next column. Pass `dir="rtl"` on an ancestor, or wrap the grid in `LayoutDirection`.

## When to use

| Do | Why |
| :--- | :--- |
| Use a data grid for cells people compare, select as a range and copy | The model is cells with an address, not records with actions. |
| Use [DataTable](/components/DataTable) for records with row selection, expansion and a toolbar | Those belong to a row, and a `grid` role has no place for them. |
| Give the grid a `labelText` | A grid has no caption of its own. |
| Set `maxHeight` for large data | The grid scrolls inside it, and only the rows in view are painted. |
| Do not nest a grid in a container that scrolls | The grid scrolls itself, and two scrollers fight over the wheel. |
