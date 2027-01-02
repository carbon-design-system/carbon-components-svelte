---
components: ["DataTable", "Pagination","Toolbar", "ToolbarContent", "ToolbarSearch", "ToolbarMenu", "ToolbarMenuItem", "ToolbarBatchActions", "ToolbarDensity", "ToolbarColumnVisibility", "ToolbarColumnSettings", "ToolbarExport", "ToolbarSortBy", "ToolbarViews", "TableColumnMenu", "TableColumnFilter", "TableFilters", "DataTableSkeleton"]
description: Data tables display structured data in rows and columns, with sorting, filtering, pagination, virtualization, and row selection and expansion.
---

<script>
  import { DataTable, DataTableSkeleton, Pagination, Toolbar, ToolbarContent, ToolbarSearch, ToolbarMenu, ToolbarMenuItem, Button, Link, Text, Tooltip, OverflowMenu, OverflowMenuItem } from "carbon-components-svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
</script>

## Basic

Create a basic table using `headers` and `rows`. Match each header key with the corresponding row property. Every header needs a unique key and every row a unique id.

<DataTable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

## Cells

Customize cell rendering with `cell` and `cellHeader` slots.

### Slotted

Use the `cell` slot to customize cell content. Access row and cell data through `let:row` and `let:cell`. For the columns you leave alone, write `let:text`: the value with the `kind`, `format`, `locale` and `display` of its column, and a dash for a missing number. Use the `cellHeader` slot for header cells.

<DataTable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
 <svelte:fragment slot="cellHeader" let:header>
    {#if header.key === 'port'}
      {header.value} (network)
    {:else}
      {header.value}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="cell" let:cell let:text>
    {#if cell.key === 'rule' && cell.value === 'Round robin'}
      <Tooltip triggerText={cell.value}>
        <p>
          Distributes requests evenly across servers.
          <Link icon={Launch} href="https://en.wikipedia.org/wiki/Round-robin_DNS" target="_blank">Read more on Wikipedia</Link>
        </p>
      </Tooltip>
    {:else}
      {text}
    {/if}
  </svelte:fragment>
</DataTable>

### Row headers

Set `rowHeader` to the key of the column that names each row. Its cells become row headers. A screen reader then says the row's name with each value, such as "Q-2287, Arrives in, 6 weeks". The cells look the same.

See [Compare rows](#compare-rows) for an example.

### Row state

The `cell` slot provides rowSelected and rowExpanded to conditionally render content based on row state.

<FileSource src="/framed/DataTable/DataTableCustomCellRowState" />

### Editable

To correct a row now and then, let the table [edit rows in place](#edit-rows). Use the `cell` slot for inputs that are always there and edit row values inline. Bind the input to the row field—for example `bind:value={row.qty}`—to update the rows array.

The table rebuilds cells only when the rows array reference changes. After an in-place edit, call `refreshRow(id)` to update columns whose display reads other fields on the same row. Use `bind:this` to obtain a reference to the component instance.

A column computed from other fields, such as a total, takes a `key` that isn't one of the row's, a `display` that computes its cells, and `sort: false`: it has no value of its own to sort by.

<FileSource src="/framed/DataTable/DataTableEditableCells" />

When you edit multiple painted rows in place, call `refreshCells()` once to rebuild derived columns for the visible window. Offscreen rows are computed when they scroll into view.

<FileSource src="/framed/DataTable/DataTableEditableCellsRefreshCells" />

### Menus and tooltips

The table's content scrolls, so it cuts off anything that opens past its edges. A menu, tooltip, popover or calendar in a cell that the table would cut off opens in a portal instead, over the page. Set the component's `portalMenu` or `portalTooltip` to `false` to keep it in the table.

<FileSource src="/framed/DataTable/DataTableCellOverlays" />

### Small graphics

[CellGraphic](/components/CellGraphic) puts a line or a bar next to a number, on one scale for the whole column. [HeatCell](/components/HeatCell) fills the cells with steps of a color, so a pattern across many columns shows first.

## Title and description

Add a title and description above the table.

The title is an `h4`. Inside a [Section](/components/Heading), it is one level below the section's heading. Set `headingLevel` to choose the level.

Without a visible title, set `aria-label` on DataTable to name the table for screen readers. It is set on the `<table>` element.

### Props

Add a title and description to provide context for the table data.

<DataTable title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

### Slottable

By default, the title renders as an `<h4>` and the description as a `<p>`.

Use slots to customize the elements and styles. Destructure the original classes with `let:props`.

<DataTable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
    <h1 slot="titleChildren" let:props {...props}>Load balancers</h1>
    <Text slot="descriptionChildren" let:props {...props} tag="span" type="body-02">Your organization's active load balancers.</Text>
</DataTable>

## AI label

Mark AI-generated content with `AILabel` in three slots. The `decorator` slot puts a label beside the title. The `headerDecorator` slot renders for each header with `let:header`, and a column with an active label shows the AI gradient in its header and every cell. The `rowDecorator` slot renders for each row with `let:row` in a narrow leading column, and a row with an active label shows the AI gradient.

<FileSource src="/framed/DataTable/DataTableAILabel" />

## Width

Control the table and column widths.

### Static

Set `useStaticWidth` to `true` to render the table with an auto width instead of 100%.

<DataTable useStaticWidth
title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

### Custom columns

Specify `width` or `minWidth` in `headers` to size a column. Unsized columns share the remaining space and grow to fit their content; a sized column stays at least that wide. This works with a [sticky header](#sticky-header).

Set `fixedLayout` to `true` to take each header's `width` as the column's exact rendered size instead of a floor content can grow past. Unsized columns then share the remainder equally.

<FileSource src="/framed/DataTable/DataTableHeaderWidth" />

### Resizing

Set `resizable` to `true` for a handle at the end of each column header. Drag it to make the column wider or narrower. Double-click it to fit the column to its longest value and its name, up to 480px or the header's `maxWidth`. Columns keep the widths above until the first change. After it, each column has a width in pixels, and the table is as wide as its columns.

| Key, on a handle | Change |
| --- | --- |
| `Left arrow`, `Right arrow` | 10px, or 40px with `Shift` |
| `Home`, `End` | The narrowest and the widest |
| `Enter` | Fits the column to its content |
| `Escape` | Cancels a drag |

A header's `minWidth` and `maxWidth` are the limits, in `px` or `rem`. No column gets narrower than 64px. A name takes up to two lines, and a tooltip shows the rest. Set `columnResizable` in a header to override `resizable` for its column.

Bind `columnWidths` to save the widths, and set it to `{}` for the columns' own widths. It changes when a drag ends, after the `resize` event. Call `preventDefault()` on the event to keep the old widths.

<FileSource src="/framed/DataTable/DataTableResizable" />

### Alignment

Set `columnAlign` in `headers` to align a column's header and cells. Values are logical: `end` is the right edge in left-to-right text and the left edge in right-to-left text; the default, `start`, is the left edge. For numbers, see [Numbers](#numbers). Sortable columns keep their sort affordance.

<DataTable
  sortable
  headers={[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "cost", value: "Monthly cost", columnAlign: "end", display: (cost) => "$" + cost },
  ]}
  rows={[
    { id: "a", name: "Load Balancer 3", protocol: "HTTP", port: 3000, cost: 1240 },
    { id: "b", name: "Load Balancer 1", protocol: "HTTP", port: 443, cost: 865 },
    { id: "c", name: "Load Balancer 2", protocol: "HTTP", port: 80, cost: 310 },
  ]}
/>

### Numbers

Set `kind: "number"` in a header for a column of numbers. The header and cells stand at the right edge, in right-to-left text too, so the ones line up in every language. All digits have the same width, a minus stays in front of its number, and `null` and `undefined` show a dash. A sort puts them last in both directions.

Rows keep the plain number, so sorting, filters and totals work with it. The table writes it in its `locale`, which defaults to the runtime locale. Set `format` to `Intl.NumberFormat` options, such as a currency or a sign. Thousands are separated in every locale; set `useGrouping: false` for years and ids.

<DataTable
  sortable
  locale="en-US"
  headers={[
    { key: "line", value: "Line" },
    { key: "last", value: "Q3 2025", kind: "number" },
    { key: "now", value: "Q3 2026", kind: "number" },
    {
      key: "change",
      value: "Change",
      kind: "number",
      format: { style: "percent", signDisplay: "exceptZero" },
    },
  ]}
  rows={[
    { id: "revenue", line: "Revenue", last: 14968, now: 17103, change: 0.1426 },
    { id: "pretax", line: "Pretax income", last: -802, now: 2497, change: null },
    { id: "tax", line: "Income tax", last: 485, now: 319, change: -0.3423 },
  ]}
/>

`display` and the `cell` slot still write the cell if you set them. Arabic and Persian digits line up in a plain value and in the text of `display`, but not in the `cell` slot. `columnAlign` has no effect on a number column. `toCsv` exports the plain number.

### Horizontal scroll

When a table's columns need more space than its container, the table becomes horizontally scrollable. To keep a column in view while the rest scrolls, see [Pinned columns](#pinned-columns).

<DataTable
  headers={[
    { key: "id", value: "ID" },
    { key: "name", value: "Name" },
    { key: "email", value: "Email" },
    { key: "department", value: "Department" },
    { key: "role", value: "Role" },
    { key: "location", value: "Location" },
    { key: "status", value: "Status" },
    { key: "lastActive", value: "Last active" },
  ]}
  rows={[
    { id: "1", name: "Aiko Tanaka", email: "aiko.tanaka@example.com", department: "Engineering", role: "Senior Software Engineer", location: "Tokyo, Japan", status: "Active", lastActive: "2 minutes ago" },
    { id: "2", name: "Marcus Johnson", email: "marcus.johnson@example.com", department: "Product Management", role: "Principal Product Manager", location: "Austin, Texas", status: "Active", lastActive: "1 hour ago" },
    { id: "3", name: "Fatima Al-Sayed", email: "fatima.alsayed@example.com", department: "Customer Success", role: "Customer Success Lead", location: "Dubai, UAE", status: "Away", lastActive: "Yesterday" },
  ]}
/>

### Pinned columns

Set `columnPinned` to `"start"` or `"end"` in a header to keep its column in view at that edge while the rest scrolls. `end` is the right edge in left-to-right text and the left edge in right-to-left text. The column shows at its edge, wherever it is in `headers`, and the other columns keep their order. The expand and selection columns stay with the columns at the start.

Pin a few narrow columns. While they leave less than 160px to scroll, the columns at the end scroll with the rest, then all of them do. Their order stays the same.

Give each pinned column a `width` in `px` or `rem`, so that it's in place before the page hydrates. The table measures other widths once it's mounted.

<FileSource src="/framed/DataTable/DataTablePinned" />

### Stacked rows

Set `stacked` to `true` to show each row as a block of labeled values while the table is narrower than 672 pixels, such as on a phone. The table measures itself, not the window, and CSS does the switch, so a server-rendered page is right before it hydrates.

The first line of a row holds its name, between its controls: the drag handle, the expand button and the checkbox before it, and its menu after it. The name is the value of the [`rowHeader`](#row-headers) column, or else of the first column. The other values follow, two to a line, each below the name of its column.

The column headers are hidden while rows are stacked, and only select all and expand all stay. Add [`ToolbarSortBy`](#several-columns) and [`TableFilters`](#by-column) to the toolbar, so that a reader can still sort and filter. Columns with a [`priority`](#priority-by-width) stay, since stacked rows have room for every value.

`stacked` has no effect with `virtualize`, whose rows need one height, or with `useStaticWidth`.

<FileSource src="/framed/DataTable/DataTableStacked" />

## Column visibility

Control which columns render without editing the `headers` definition.

### Hidden columns

Set `columnHidden` to `true` on a header to skip that column in render while keeping it in `headers`. A single canonical header list keeps column order and definitions stable across toggles. Hidden columns are excluded from toolbar search, since a match the reader cannot see is a result they cannot explain. An active sort on a hidden column still applies, because hiding is presentational.

<DataTable
  headers={[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule", columnHidden: true },
  ]}
  rows={[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin",
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin",
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation",
    },
  ]}
/>

### Priority by width

Set `priority` on a header to say when its column leaves a table that has no room for every column. The highest number leaves first, and a column without `priority` stays. The table measures itself, not the window, so it also reacts when a side panel opens. A column asks for its content on one line, up to 240 pixels, or for its `width`.

An expanded row shows the values of the columns that left, rendered with the same `cell` slot. Listen to `on:columns` to put them somewhere else, such as in a side panel: `detail.shown` and `detail.dropped` hold the headers. Search and print still include these columns. The server renders every column, and the table drops columns once it is measured in the browser.

With [`ToolbarColumnSettings`](#column-panel) in the toolbar, its button counts the columns without room, and its panel marks them.

<FileSource src="/framed/DataTable/DataTableColumnPriority" />

### Visibility menu

Add `ToolbarColumnVisibility` to a `Toolbar` for a ready-made column picker. It edits a bound `headers` array directly, so `DataTable` reflects each choice: picking an item toggles `columnHidden` for that column and keeps the menu open. Press <DocKbd label="Escape" /> to close it, and the last visible column's item is disabled so a table never loses every column. Pass `toggleableKeys` to restrict the menu to a subset of columns; the rest are omitted and keep their current visibility.

<FileSource src="/framed/DataTable/DataTableToolbarColumnVisibility" />

### Persisting visibility

`headers` can carry functions in `display` and `sort`, so persisting the array itself through `LocalStorage` would silently drop them on the next page load. `toColumnSettings` converts a header array into a small `{ order, hidden, pinned }` object instead, safe to serialize; `applyColumnSettings` converts it back onto the original header array, keeping the functions intact. Store the settings object, not the headers, and derive `headers` from it on every change.

<FileSource src="/framed/DataTable/DataTableToolbarColumnVisibilityPersist" />

### Column panel

Add `ToolbarColumnSettings` to a `Toolbar` to also let people order and [pin](#pinned-columns) columns. Like `ToolbarColumnVisibility`, it edits a bound `headers` array. Drag a column by its handle, or use its menu for the same moves. A column dropped in another group is pinned or unpinned. From 20 columns on, the panel has a search field.

With `resizable` on the table, a button fits every column to its content and shares the room that's left between them. It fires the table's `resize` event with `null` for its `key`.

Columns in `lockedKeys` can move, but can't be hidden. Reset goes back to `defaultSettings`, or else to the `headers` that the panel started with. Set it when those come from saved settings. In a `resizable` table it also sets `columnWidths` to `{}`. Headers with `empty: true`, such as a column of menus, aren't in the panel.

Save the `settings` of the `change` event. Settings that were saved without `pinned` leave each header's `columnPinned` as it is.

<FileSource src="/framed/DataTable/DataTableToolbarColumnSettings" />

## Saved views

Add `ToolbarViews` at the start of a `Toolbar` to give a name to a state of the table: its search, sort, page size, columns, and any other value in the store. Keep the state in a `writable` store, pass that as `table`, and bind the table to it.

A view that differs from the table has a "Changed" tag, Save and Reset. Choosing another view doesn't ask about changes. They wait in their view, and the list marks it.

<FileSource src="/framed/DataTable/DataTableToolbarViews" />

A view's `state` has no `page` and no `selectedRowIds`, and a chosen view starts at page 1. A key that a view lacks has the value of the first view, so `{ search: "EMEA" }` is a whole view. Give the first view all keys and set `locked`, so that people can always go back to it.

| Property | What it does |
| :--- | :--- |
| `locked` | The view can't be saved over, renamed or deleted |
| `shared` | Lists the view under "Shared", or under "Yours" with `false` |

`on:change` has the `type` (`create`, `save`, `rename` or `delete`), the `view` and all `views`, to send to a server. Bind `drafts` to keep the changes that weren't saved, too.

Set `shareText` for a checkbox that shares a new view, and `linkTo` for a "Copy link" action. The link gets the state with its changes, so it works for someone who doesn't have the view.

## Column menu

Fill the `headerMenu` slot to put a menu in each column header. It renders for each header with `let:header`. The button shows while the header is hovered or focused, and always on a touch screen. A click on the name still sorts.

`TableColumnMenu` is a ready-made menu for the slot. It leaves out what a column can't do, and a column with nothing to offer has no button.

- **Sort** shows for a sortable column. The names of the directions fit its values, such as "Smallest first" for numbers. Set `type` if the first value doesn't tell, as with dates in strings. The table's `sort` event fires as it does for a click on the name.
- **Group by** shows with `groupable`. Bind the `groupBy` you pass to the table.
- **Pin to start** and **Pin to end** show with `pinnable` and a bound `headers`. An unpinned column goes back to its old place.
- **Move before** and **Move after** show with `movable` and a bound `headers`, and name the neighbor to trade places with. A column stays on its side of a pin.
- **Fit to content** shows for a column that people can [resize](#resizing).
- **Hide column** shows with a bound `headers`, for every column but the first. Add a [visibility menu](#visibility-menu) so that a hidden column can come back.

Items in the default slot follow the sort directions.

<FileSource src="/framed/DataTable/DataTableColumnMenu" />

### Show as

Use `showAs` to show a number column as a share of its total, a rank, a running total or a change from another column. It works out the numbers and leaves the rows as they are. Show them in the `cell` and `footerCell` slots.

```js
const { shown, total } = showAs(foundRows, { key: "december" }, "share", rows);
shown.get(row.id); // 0.301
```

Pass every row as the last argument, so that a search doesn't turn one service into 100%. A row without a value isn't in `shown`, and a change is `null` without an earlier value. Its total counts only the rows with both numbers.

Say what a changed column shows under its name, and in the names of an export. To sort by the change, set `externalSort` and sort the rows yourself, as here.

<FileSource src="/framed/DataTable/DataTableShowAs" />

## Pivot

Use `pivot` to turn records into a table of totals: the values of one field become columns, and each row has a number for each of them. It returns `headers`, `rows` and `groupBy` for the table, and `totals` for the `footerCell` slot.

```js
const { headers, rows, groupBy, totals } = pivot(payments, {
  rows: ["bank", "month"],
  columns: "reason",
  value: "amount",
});
totals["column:Timed out"]; // 59800
```

| Option | Description |
| :--- | :--- |
| `rows` | The fields whose values are the rows. Each is a key or a header with its own `value`, `display` or `width`. With two or more, the first one names the [row groups](#row-groups) and has no column |
| `columns` | The field whose values are the columns, as a key or as `{ key, display }` |
| `columnOrder` | Values to put first, also without records. The others follow in the order of the records |
| `value` | The number field. Without it, records are counted |
| `summary` | `"sum"`, `"average"`, `"min"`, `"max"` or `"count"` |
| `share` | `"row"`, `"column"` or `"all"` shows each cell as a percentage of that total. Works with `"sum"` and `"count"` |
| `format` | `Intl.NumberFormat` options for the amounts |
| `totalText` | Heading of the last column, `"All"` by default |
| `emptyText` | Name for the records without a value in a field, `"None"` by default |

- **Keys:** a column's key is `column:` and its value, and the last column is `column-total`. They stay the same when new records add a column.
- **Dashes:** a pair without records is `null`, not 0.
- **Totals** come from the records, so an average isn't an average of averages. With `share` they stay amounts. A search updates the headings of the groups, but not `totals` and not what a share is a part of.
- **Order:** rows and columns follow the records. Sort the records to change it.

Shares are on one scale in every row, so [HeatCell](/components/HeatCell) can shade them.

<FileSource src="/framed/DataTable/DataTablePivot" />

## Column groups

Give neighboring headers the same `group` to put one heading above them, such as a quarter over its plan and actual figures. Sorting stays on the columns. A header with no `group` spans both rows, and a group whose columns are all [hidden](#column-visibility) is gone.

Keep `value` short, since the heading already says the rest. Outside the header, the group comes first: a sort is announced as "Sorted by Q1 Actual, ascending", and `ToolbarColumnVisibility` and `toCsv` name the column "Q1 Actual".

<DataTable
  sortable
  headers="{[
    { key: "name", value: "Cost center" },
    { key: "q1.plan", value: "Plan", group: "Q1", columnAlign: "end" },
    { key: "q1.actual", value: "Actual", group: "Q1", columnAlign: "end" },
    { key: "q2.plan", value: "Plan", group: "Q2", columnAlign: "end" },
    { key: "q2.actual", value: "Actual", group: "Q2", columnAlign: "end" }
  ]}"
  rows="{[
    { id: "a", name: "Order platform", q1: { plan: 2071, actual: 2083 }, q2: { plan: 2111, actual: 2114 } },
    { id: "b", name: "Payments", q1: { plan: 2797, actual: 2809 }, q2: { plan: 2837, actual: 2840 } },
    { id: "c", name: "Search", q1: { plan: 940, actual: 952 }, q2: { plan: 980, actual: 983 } }
  ]}"
/>

### Custom heading

Use the `headerGroup` slot to replace the text of a heading. It receives the `group` and its visible `headers`.

<FileSource src="/framed/DataTable/DataTableHeaderGroups" />

## Below the header

Use the `headerBelow` slot for a row under the column names, such as a [ColumnProfile](/components/ColumnProfile) for each column. The row stays with the names when the header sticks, and its cells follow the columns when they are pinned, resized or hidden. The row hides while the slot has no element, so a toolbar button can turn it off. A [TimelineAxis](/components/TimelineBar) goes there too, for a column of dates.

<FileSource src="/framed/ColumnProfile/ColumnProfileTable" />

## Sticky header

Set `stickyHeader` to keep the header in view while the rows scroll, in a box of their own or with the page.

### Scrolling

Set `stickyHeader` to `true` to fix the header in place. This adds a maximum height to force scrolling. If the table's content is also wider than its container, scrolling horizontally moves the header and body together, with a scrollbar on the table's container.

<DataTable
  stickyHeader
  headers={[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" },
  ]}
  rows={Array.from({ length: 20 }).map((_, i) => ({
    id: i,
    name: "Load Balancer " + (i + 1),
    protocol: "HTTP",
    port: i % 3 ? (i % 2 ? 3000 : 80) : 443,
    rule: i % 3 ? "Round robin" : "DNS delegation",
  }))}
/>

### Empty column

A header with `empty: true` shows no label, but body cells can still render content. Set its `value` to name the column for screen readers. The name stays visually hidden. Without a `value`, the header has no accessible name, and axe reports an empty table header. For row-actions overflow menus, also set `columnMenu: true` so the column stays narrow and the menu trigger stays centered. With stickyHeader enabled, the empty column stays aligned with its body cells.

<DataTable
  stickyHeader
  headers={[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" },
    { key: "overflow", empty: true, value: "Actions", columnMenu: true },
  ]}
  rows={Array.from({ length: 20 }).map((_, i) => ({
    id: i,
    name: "Load Balancer " + (i + 1),
    protocol: "HTTP",
    port: i % 3 ? (i % 2 ? 3000 : 80) : 443,
    rule: i % 3 ? "Round robin" : "DNS delegation",
  }))}
>
  <svelte:fragment slot="cell" let:cell>
    {#if cell.key === "overflow"}
      <OverflowMenu flipped>
        <OverflowMenuItem text="Restart" />
        <OverflowMenuItem text="API documentation" />
        <OverflowMenuItem danger text="Stop" />
      </OverflowMenu>
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>

### Max height

By default, stickyHeader caps the table height at 300px. Override the cap with `stickyHeaderMaxHeight`. Pass a number (interpreted as px) or a CSS length string such as `"24rem"`.

<FileSource src="/framed/DataTable/StickyHeaderMaxHeight" />

### Stick to the page

Set `stickyHeader` to `"page"` when the page is mostly one long table. The table gets no scroll box, so the page keeps one scrollbar. The header sticks below the UI Shell `Header` and any sticky bar above the table, such as a sticky `Toolbar`.

A table wider than its container still scrolls sideways. Its header sticks only in browsers with single-axis scroll containers (`overflow: auto clip`), such as current versions of Chrome. In others, such as Safari, it scrolls away as it does without `stickyHeader`.

`"page"` has no effect with `virtualize`, which scrolls the rows in a box and keeps the header in view there.

<FileSource src="/framed/DataTable/DataTableStickyPageHeader" />

## Virtualization

Set `virtualize` to render only the visible rows, improving performance for large datasets.

### When to virtualize

Every row a table renders costs time to mount, sort, and filter. Past a few hundred rows, set `virtualize` or `pageSize` so the table only renders the rows in view or on the current page. Virtualization stays opt-in because it changes the layout: the body gets a fixed height and the header sticks.

Measured in Chromium on an Apple M2, with 1,000 rows and three columns (script, style, and layout):

| Interaction | Every row rendered | `virtualize` |
| --- | --- | --- |
| Sort a column | about 30 ms | under 2 ms |
| Search, narrowing to 111 rows | about 9 ms | under 2 ms |
| Clear the search, remounting 889 rows | about 40 ms | under 2 ms |

| Do | Why |
| --- | --- |
| Set `virtualize` or `pageSize` once a table can hold a few hundred rows. | A sort or a cleared search then touches only the rows in view, so it fits in a frame. |
| Set `debounce` on `ToolbarSearch` when a large table renders every row. | Rows filter once typing pauses, so each keystroke paints right away. |
| Set `deferFilter` on `ToolbarSearch` when clearing the search must paint at once. | The input and clear button update first, then the rows filter in the next task. Filtering becomes asynchronous. |
| Keep cell slots light, such as text and icons, in tables that render every row. | Each row mounts its cells, so a widget in every cell multiplies the mount cost. |

### Large datasets

Virtualization renders only rows visible in the viewport, improving performance for large datasets. Set `virtualize` to `true` to enable. The header stays visible while scrolling—sticky positioning is applied automatically. Use `stickyHeader` when you need the full sticky-header layout. Container height defaults to 10 rows (itemHeight × maxVisibleRows). With `stickyHeader`, a numeric `stickyHeaderMaxHeight` drives the container height instead, so the virtual window matches the visible scroll area; a string value such as `"50vh"` does not.

The example below shows 10,000 rows with a filterable toolbar; only visible rows are rendered in the DOM.

<FileSource src="/framed/DataTable/VirtualizedDataTable" />

Pass an object instead of `true` to customize behavior further. Besides the options below, `threshold` (default 100) sets the minimum row count before virtualization activates—smaller tables render normally—and `maxItems` caps how many rows are ever rendered, regardless of dataset size.

When `stickyHeader` is `false`, bind `scrollContainerRef` to obtain the scrolling element and control its position programmatically, for example resetting scroll to the top after the row data changes.

### With a sticky header

Combine `virtualize` with `stickyHeader` and a numeric `stickyHeaderMaxHeight` to keep the virtual window sized to the visible scroll area.

<FileSource src="/framed/DataTable/VirtualizedStickyHeader" />

### Fill the pane

Set `fill` to make the table as high as its parent, such as a pane of a [Splitter](/components/Splitter) or a page that fills the window. The title, the toolbar and the header stay in view, and the rows scroll. The table follows its parent, so you don't measure anything: not when a pane is dragged, and not when a banner appears above it. It works with and without `virtualize`.

The parent needs a height of its own. In a parent without one, the table has the height it has without `fill`. To put a `Pagination` or a banner in the same pane, make the pane a flex column.

`fill` replaces `stickyHeaderMaxHeight` and the `containerHeight` and `maxVisibleRows` of `virtualize`.

<FileSource src="/framed/DataTable/DataTableFill" />

### Custom overscan

Overscanning renders extra rows above and below the viewport for smoother scrolling. The default overscan is 3. Set `overscan` to control how many extra rows are rendered.

<FileSource src="/framed/DataTable/VirtualizeOverscan" />

### Custom row height

By default, virtual row height matches the table size variant (48px medium, 24px compact, 32px short, 64px tall). Use `rowClass` for a custom row height via CSS, and set matching `itemHeight` for correct virtualization.

<FileSource src="/framed/DataTable/VirtualizeRowHeight" />

### Custom max visible rows

By default, the table shows 10 rows in the viewport. Set `maxVisibleRows` to control how many rows are visible at once. Container height is itemHeight × maxVisibleRows, or use `containerHeight` for pixel-based control.

<FileSource src="/framed/DataTable/VirtualizeMaxVisibleRows" />

### Load more

`scrollend` fires when the virtualized table body is scrolled near the bottom. Use it to append the next page of `rows`. The component does not fetch or mutate `rows` for you.

This is a library load-more signal, not the browser's native `scrollend` (scroll stopped). It fires once per approach to the bottom, re-arming after the user scrolls away and when `rows` grows so another page can be requested.

`scrollend` only fires when `virtualize` is enabled. `pageSize` tables paginate instead of scroll-appending, and there is no scroll listener at all when both are off.

<FileSource src="/framed/DataTable/ScrollEndDataTable" />

## Toolbar

Add a Toolbar above the table for search, menus, and actions. A field in it, such as a [Dropdown](/components/Dropdown), is as high as the toolbar: 48px, 32px in a `short` table and 24px in a `compact` one. So is an [OverflowMenu](/components/OverflowMenu). Set their own `size` for another height.

### Search & actions

Add a toolbar with search, menu, and actions above the table.

<DataTable title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch />
      <ToolbarMenu>
        <ToolbarMenuItem primaryFocus>Restart all</ToolbarMenuItem>
        <ToolbarMenuItem href="https://cloud.ibm.com/docs/loadbalancer-service">
          API documentation
        </ToolbarMenuItem>
        <ToolbarMenuItem hasDivider danger>Stop all</ToolbarMenuItem>
      </ToolbarMenu>
      <Button>Create balancer</Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>

### Small

Use `size="short"` for a more compact table. The toolbar inherits a matching size from the parent DataTable: short uses the small toolbar and compact uses the [extra small toolbar](#compact). Set `size` on the toolbar to override the inherited value (see [toolbar size override](#size-override)).

<DataTable size="short" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch />
      <ToolbarMenu>
        <ToolbarMenuItem primaryFocus>Restart all</ToolbarMenuItem>
        <ToolbarMenuItem href="https://cloud.ibm.com/docs/loadbalancer-service">API documentation</ToolbarMenuItem>
        <ToolbarMenuItem hasDivider danger>Stop all</ToolbarMenuItem>
      </ToolbarMenu>
      <Button>Create balancer</Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>

### Small (button kinds)

Buttons of every kind resize to match the small toolbar, not only `kind="primary"`.

<DataTable size="short" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
  ]}"
>
  <Toolbar>
    <ToolbarContent>
      <Button kind="primary">Primary</Button>
      <Button kind="secondary">Secondary</Button>
      <Button kind="tertiary">Tertiary</Button>
      <Button kind="danger">Danger</Button>
      <Button kind="ghost">Ghost</Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>

### Small (large button)

A `size="short"` toolbar grows to fit an explicit `size="lg"` or `size="xl"` `Button`, instead of clipping it down to the toolbar's height.

<DataTable size="short" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
  ]}"
>
  <Toolbar>
    <ToolbarContent>
      <Button size="lg">Large</Button>
      <Button size="xl">Extra large</Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>

### Size override

Set `size` on the toolbar to override the size inherited from the DataTable. Here, `size="tall"` on the table pairs with `size="sm"` on the toolbar.

<DataTable size="tall" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <Toolbar size="sm">
    <ToolbarContent>
      <ToolbarSearch />
      <ToolbarMenu>
        <ToolbarMenuItem primaryFocus>Restart all</ToolbarMenuItem>
        <ToolbarMenuItem href="https://cloud.ibm.com/docs/loadbalancer-service">API documentation</ToolbarMenuItem>
        <ToolbarMenuItem hasDivider danger>Stop all</ToolbarMenuItem>
      </ToolbarMenu>
      <Button>Create balancer</Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>

### Overflow

Set `overflow="popover"` on `Toolbar` to move `ToolbarContent` into a popover when the toolbar is narrower than its controls need, and back when it is wide enough. A "More" button opens the popover; set `moreText` to rename it. The toolbar measures its content, so a longer label or a translation moves the controls at the right width, with no breakpoint.

Place a persistent `ToolbarSearch` before `ToolbarContent` to keep it in the row. It shrinks to 8rem before the content moves. The server renders every control in the row.

Opened with <DocKbd label="Enter" /> or <DocKbd label="Space" />, the popover moves focus to its first control. <DocKbd label="Escape" /> closes it and returns focus to the "More" button. Drag the slider to narrow the table.

<FileSource src="/framed/DataTable/DataTableToolbarOverflow" />

### Overflow (labels)

Bind `collapsed` on `Toolbar` to show labels in the popover that the row hides. Here, the dropdown's "Protocol" label shows only in the popover.

<FileSource src="/framed/DataTable/DataTableToolbarOverflowLabels" />

### Sticky

Set `sticky` on `Toolbar` to keep it pinned while the page or its scroll container scrolls, so batch actions stay reachable on a long table. Set `stickyOffset` to the distance from the top edge while stuck; a number is treated as pixels and a string can be any CSS length. When a UI Shell `Header` is on the page, the offset defaults to the header's 48px height so the toolbar does not slide under it. Pass `stickyOffset={0}` to opt out.

Set `stickyOffset="stack"` to stick the toolbar below the `Header` and any sticky bar above it, such as a sticky `PageHeader`; see [Sticky bars](/sticky#offsets-that-stack).

Bind `stuck` on `Toolbar` to know when it is pinned with rows scrolling under it. While stuck, the toolbar also has the `bx--table-toolbar--stuck` class.

<FileSource src="/framed/DataTable/DataTableStickyToolbar" />

### Compact

Use `size="compact"` for the table. The toolbar inherits the extra small (xs) size to match the compact row height.

<DataTable size="compact" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch />
      <ToolbarMenu size="xs">
        <ToolbarMenuItem primaryFocus>Restart all</ToolbarMenuItem>
        <ToolbarMenuItem href="https://cloud.ibm.com/docs/loadbalancer-service">API documentation</ToolbarMenuItem>
        <ToolbarMenuItem hasDivider danger>Stop all</ToolbarMenuItem>
      </ToolbarMenu>
      <Button>Create balancer</Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>

### Selectable rows

Set `selectable` to `true` to enable selectable rows. Here, the toolbar is used standalone. For batch actions on selected rows, see [batch selection with toolbar](#actions-toolbar).

<DataTable selectable size="short" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent />
      <Button>Action</Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>

## Toolbar search with typeahead

Compose [SearchMenu](/components/SearchMenu) in the toolbar for a search typeahead with suggestions. `SearchMenu` does not read the `DataTable` context, so bind to `value` and filter the rows in the consumer. Selecting a suggestion sets `value`. For built-in row filtering without a menu, use [ToolbarSearch](#filtering).

<FileSource src="/framed/DataTable/DataTableSearchMenu" />

## Export

Serialize headers and rows to a CSV string with `toCsv`. It applies each column's `display` formatting and skips empty and hidden columns, so the export matches what the table renders. It returns a string instead of triggering a download; pass the result to [`downloadFile`](/components/Link#download-link) (or wire it into [`LinkDownload`](/components/Link#download-link)) when you want a file. Export the current view by passing the rows matching `filteredRowIds`; values a spreadsheet would read as formulas are prefixed with a single quote unless `escapeFormulas` is `false`.

<FileSource src="/framed/DataTable/DataTableExport" />

### Export menu

Add `ToolbarExport` to a `Toolbar` for a menu that downloads the table as a file. `formats` takes `"csv"`, `"tsv"` and `"json"`. The file has the rows and columns in the order the table shows them, also the columns that have no room on a narrow screen. Set `rowScope` to choose the rows:

| `rowScope` | Rows in the file |
| :--- | :--- |
| `"filtered"` (default) | All that match the filters, on every page |
| `"page"` | The current page |
| `"selected"` | The selected rows that match the filters. Use it in `ToolbarBatchActions`, with `iconOnly` set to `false` |

Set `bom` if people open the CSV file in Excel, which needs it to read accents and other non-ASCII text.

<FileSource src="/framed/DataTable/DataTableToolbarExport" />

### Export rows from a server

A table that loads one page at a time doesn't have the other rows. Give `ToolbarExport` a `rows` function that returns all of them. The export waits for it. To let the server make the file, call `preventDefault()` on the `export` event instead, and use `format` in `event.detail` for your request.

<FileSource src="/framed/DataTable/DataTableToolbarExportServer" />

## Print

Set `print` to print every row and column. Without it, a printed page has only the rows on screen and cuts off the last columns. While the page prints, a plain table takes the place of this one. The browser's print command and `print()` both work.

| What | On paper |
| :--- | :--- |
| Rows | All that match the filters, in the table's order, not only the current page |
| Each page | The title, the text in `about`, and the column names |
| Columns that don't fit | Print as a second part, which starts with the first column again. Set `wide` to `"turn"` for landscape pages instead, a good choice for up to 11 columns |
| Cells | The text of `display`, not the `cell` slot |
| Groups | Every heading with its number of rows and its totals, and all its rows, also when it is collapsed |
| Left out | The toolbar, checkboxes, menus, expanded rows, and a [Pagination](/components/Pagination) after the table |

Set `print` in a header to the column's width on paper, in pixels. The default is 104, and a portrait page has room for 691.

The rest of your page prints too. Hide what doesn't belong on paper with `@media print`, and number the pages with `@page { @bottom-right { content: counter(page); } }`.

<FileSource src="/framed/DataTable/DataTablePrint" />

### Rows from a server

A table that loads one page at a time doesn't have the other rows. Give `print` a `rows` function that returns all of them, and call the table's `printRows` method from a button. It waits for the rows, then prints. The browser's own print command can't wait, so it prints the rows that the table has.

<FileSource src="/framed/DataTable/DataTablePrintServer" />

## Filtering

Filter rows with `shouldFilterRows`.

### Client-side

Set `shouldFilterRows` to `true` to enable client-side filtering. The default filter compares cell values as strings. In a table with [row groups](#row-groups), a match on the name of a group keeps all its rows. When a search matches nothing, show a message with the [empty state](#empty-state).

For pagination with filtering, bind to `filteredRowIds` and pass its length to the pagination totalItems.

<FileSource src="/framed/DataTable/DataTableFilterable" />

### Custom

Pass a function to `shouldFilterRows` to implement custom filtering logic. The function receives the row and the search text, trimmed and in lowercase, so lowercase the text of the cell before you compare.

<FileSource src="/framed/DataTable/DataTableFilterCustom" />

### By column

Set `filters` to a list of filters. A row shows when it matches every filter, and the search if there is one. The list is plain data, so you can save it, send it to a server or put it in a URL.

| `op` | Matches |
| --- | --- |
| `"eq"` | Any of the `values`. `""` matches an empty cell |
| `"contains"` | Text with any of the `values`, in upper or lower case |
| `"gte"`, `"lte"` | Numbers and dates from the value on, or up to it |
| `"between"` | Numbers and dates from the first value up to the second. An end that is `""` has no limit |

Write a date as `"2026-12-18"`. It counts the whole day, also when the cells have a time. A time with a zone, such as `"2026-12-18T23:30:00Z"`, counts on the day it is for the reader. `negated: true` leaves out what the filter matches. A filter without `values` leaves every row, and so does one with an unknown `op`, which the table warns about in the console. For a column with objects, set `matches` in its header.

<FileSource src="/framed/DataTable/DataTableFilterColumns" />

### Active filters

Add `TableFilters` below the toolbar to show a tag for each filter and the number of rows. A tag removes its filter, also when the column is hidden. Bind `filters`, because the table changes them. A header's `display` formats the values. Set `filterText` for a column with objects.

The table dispatches `filter` before it changes the list. Call `preventDefault()` to keep the list as it is. With `pageSize`, set `page` to 1 there.

<FileSource src="/framed/DataTable/DataTableActiveFilters" />

Set `persistent` to show the number of rows without a filter too. The first filter then doesn't move the table.

### From the column menu

Put a `TableColumnFilter` in the `filter` slot of `TableColumnMenu`, and set `filter` in the header of each column to filter. The menu then opens a form for that column.

| `filter` | Form |
| --- | --- |
| `"list"` | A check box for each value, with the number of rows it has while the other filters are on |
| `"number"` | From and To. Either can be empty |
| `"date"` | From and To, with a calendar. Use dates such as `"2026-12-18"` or `Date` objects in the rows |
| `"text"` | Text that the cell contains |

<kbd>Enter</kbd> or Apply sets the filter. <kbd>Escape</kbd> or a click outside leaves it as it was. A filtered column shows a filter icon in place of its menu's dots.

The form can't edit a filter with `negated`. It shows one as a tag, such as "Is not Draft", with a button to remove it. Apply keeps it until you choose something else.

<FileSource src="/framed/DataTable/DataTableColumnFilter" />

### From a chart

Put a [BarChart](/components/BarChart#range) with `brushable` above the table to filter it by a range of weeks. Keep the range in `filters` and pass it back to the chart, so that removing its tag also clears the chart.

<FileSource src="/framed/DataTable/DataTableChartFilter" />

### Filter on a server

Set `externalFilter` when a server applies the filters. The table then shows `rows` as given. Read `detail.filters` in `on:filter` to build the request, and set `loading` until the rows arrive. If the server returns one page, set the `filteredRows` and `allRows` texts of `TableFilters` in `translateWithId`, since the table counts only the rows it has.

The values in a list also come from the table's rows. For a table with one page of them, pass `options` to `TableColumnFilter`, such as `[{ value: "Approved", count: 120 }]`. Leave out `count` to show none.

### Debounced

Set `debounce` on `ToolbarSearch` to the number of milliseconds to wait after typing stops before rows are filtered, which keeps large tables responsive. The `value` still updates on every keystroke, and clearing the search filters immediately. The default of `0` filters on every keystroke.

<FileSource src="/framed/DataTable/DataTableFilterDebounce" />

### Deferred

Set `deferFilter` on `ToolbarSearch` to let the browser paint before rows are filtered. The `value` updates at once, so the input and the clear button respond right away, and the table re-renders in the task that follows. Unlike `debounce`, clearing is deferred too, and typing is never delayed by a timer.

Filtering becomes asynchronous: `filteredRowIds` and the rows update shortly after `value`, not in the same update. Rapid changes coalesce, so only the latest value is filtered. Combine it with `debounce` to wait for typing to pause first, then yield before filtering. The first filter on mount stays synchronous.

<FileSource src="/framed/DataTable/DataTableFilterDefer" />

### Strategy

By default (`filterMode="remove"`), filtering unmounts non-matching rows, resetting focus, draft inputs, and open menus. This keeps the DOM small for large tables.

Set `filterMode` to `"hide"` to keep every row mounted and hide non-matching rows instead, preserving row state when cells hold inputs or other widgets. Type a note in the example, filter the row away, then clear the search—the note remains.

Setting `filterMode` to `"hide"` has no effect when pageSize is set or virtualization is enabled. Selection, select all, and filteredRowIds still reflect matching rows only.

<FileSource src="/framed/DataTable/DataTableFilterMode" />

## Empty state

When no rows are displayed, the table renders one row that spans every column. It shows `noResultsText` ("No results") when a filter matches none, and `emptyText` when `rows` is empty. `emptyText` is empty by default, so a table that loads its rows later doesn't flash a message before they arrive. Set it once the table has loaded with no rows. The headers stay visible, so the table keeps its shape. An empty string renders no row.

### Text

Set `emptyText` and `noResultsText` to say what the table holds.

<DataTable
  headers="{[
    { key: "name", value: "Name" },
    { key: "region", value: "Region" },
    { key: "status", value: "Status" }
  ]}"
  rows="{[]}"
  emptyText="No deployments in this region yet"
/>

### Slots

Use the `empty` and `noResults` slots for richer content, such as an [EmptyState](/components/EmptyState) with an action. Screen readers hear the row's text when it appears, from a status region the table keeps mounted, so don't set `role="status"` on the content.

Type a search that matches nothing, then use the action in each state.

<FileSource src="/framed/DataTable/DataTableEmptySlot" />

| Do | Why |
| --- | --- |
| Lead with a positive title ("Start by adding a deployment") | Carbon's empty-state pattern asks for the next step, not a dead end |
| Say why the search found nothing ("No results for ...") | Tells no data apart from no match |
| Offer one action | More than one competes for attention |

## Loading

Set `loading` to `true` while the table's rows are requested, such as after a `sort` event with `externalSort` or a page change. The current rows stay readable, and the table is marked busy for screen readers. A request that takes longer than 300 ms turns the rows paler, so a fast answer changes nothing but the rows.

To say what the table waits for, add an indicator where it fits, such as an [`InlineLoading`](/components/InlineLoading) in the toolbar. Give it a `delay`, so a fast answer doesn't flicker, and `aria-live="off"`, since the table announces the wait.

Sort, search and page while a request runs, and let the newest request win. After 300 ms the checkboxes and radio buttons can't be changed, since the rows are about to be replaced. They keep their focus and their values in a form.

<FileSource src="/framed/DataTable/DataTableLoading" />

### First load

Before the first rows arrive, `loading` shows skeleton rows under the real header. Their blocks fade in after 240 ms, so a fast answer never shows them. Set `skeletonCount` to the page size to keep the table's height. Columns take their width from their content, so set a `width` on each header to keep them from moving when the rows arrive. The `loading` slot replaces the skeleton rows.

<DataTable
  loading
  skeletonCount={3}
  headers="{[
    { key: "name", value: "Name", width: "40%" },
    { key: "region", value: "Region", width: "30%" },
    { key: "status", value: "Status", width: "30%" }
  ]}"
/>

### Announcements

With `externalSort`, screen readers hear the sort when its rows arrive, not when the header is pressed. A request that takes longer than a second also announces `loadingText`, then `loadedText` when new rows arrive. If the request fails and `rows` stays the same, the table announces nothing. Show the error in a [notification](/components/InlineNotification) and leave the rows from before.

Don't set `loading` for a refresh nobody asked for, such as polling. It locks the selection and announces the wait.

## Row styling

Apply alternating colors or custom row classes.

### Zebra

Set `zebra` to `true` to add alternating row colors.

<DataTable zebra
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

### Custom classes

Use `rowClass` to apply custom CSS classes to rows. Pass a string for a static class, or a function that receives row, rowIndex, selected, and expanded and returns conditional classes. Try selecting and expanding rows to see the custom styles.

<FileSource src="/framed/DataTable/DataTableRowClass" />

### Custom cell classes

Set `cellClass` to a string or a function that returns a class for each data cell. The function receives the row, cell, rowIndex, cellIndex, selected, and expanded. It does not apply to the select, expand, header, or footer cells.

A hovered or selected row uses its own text color, as in Carbon, so a color set by `cellClass` shows only at rest.

<FileSource src="/framed/DataTable/DataTableCellClass" />

## Footer

Use the `footerCell` slot to render a summary row aligned to the table columns. The slot receives each header, so it can decide what to render per column and leave the rest blank.

Compute totals, averages, and counts yourself; the table does not aggregate. The footer renders once for the whole table rather than once per page, and it stays in place while virtualized rows scroll.

<FileSource src="/framed/DataTable/DataTableFooter" />

## Missing and estimated values

Numbers that look the same aren't always equally sure: one is missing, one is an estimate until the invoice comes, one is three days old. Mark these values, and let the total say what it leaves out.

| Do | Why |
| :--- | :--- |
| Put a mark next to the value it is about | A column for notes makes people match a note to a column |
| Keep the marks apart from the rows | Sorting and sums still work with plain numbers |
| Use shapes, not colors | An estimate isn't an error, and red or yellow would be the loudest thing in the table |
| Show a dash for a missing value, as `kind: "number"` does, and 0 for zero | A zero is a value |
| Give the reason in a [Toggletip](/components/Toggletip), with the row and column in its `iconDescription` | It opens on a press, so it works with touch, a keyboard and a screen reader |
| Write what is missing or estimated under the total | People know that the total will change. A late or unusual value is a real value, so the total doesn't mention it |
| Count the marks above the table, as filters | People find the marked rows in a long table. The total then counts only the rows shown |

<FileSource src="/framed/DataTable/DataTableValueMarks" />

## Row groups

Set `groupBy` to a column key, or to a function that names a group, to put rows under a heading with their number. Set `summary` on a header to `"sum"`, `"average"`, `"min"` or `"max"` to show the total of that column on each heading. For a total that can't be added up, such as a percentage, set it to a function that gets the group's rows. `display` formats totals too, and is then called without a row.

A click on a heading collapses its group. Bind to `collapsedGroups` to read or set which groups are collapsed, by name.

- **Sorting** moves rows inside their group. Sorting by the grouped column moves the groups, and sorting by a column with a `summary` puts them in the order of their totals. A group without a total goes last. With [several columns](#several-columns), groups that are equal in the first one of these go by the next.
- **Searching** updates the counts and totals. A group with no match goes away.
- **Selecting** a group with `batchSelection` selects all its rows.

<FileSource src="/framed/DataTable/DataTableRowGroups" />

For a long table, set [`virtualize`](#virtualization) instead of `pageSize`. Pages count rows and not headings, a group that goes on repeats its heading, and groups don't collapse, since the rows of a collapsed group would leave a page almost empty.

Use the `groupHeading` and `groupCell` slots to change what a heading shows. In `groupCell`, `let:text` is the total as the table writes it. The table has one level of groups.

## Reorder rows

Use `reorderable` where the order is the data, such as the steps of a runbook or a list of priorities. Each row gets a handle. Drag it, or press it for a menu with every move, which works with touch, a keyboard and a screen reader.

The table doesn't change `rows` itself. Handle `row:move` and set `rows` to `detail.rows`. To save the order first, set it once the request is done. The table announces a move when the new order arrives. `detail.ids` and `detail.index` say what moved where, for an API that takes only that.

<FileSource src="/framed/DataTable/DataTableReorder" />

Drag a selected row to move the whole selection. A selection always lands together. With `groupBy`, a row stays in its group.

A search or a page shows a part of the rows. "Move up" then goes past the next row in view, and "Move to position" also reaches the rows on other pages. While the table is sorted, a row can't be moved, and the menu offers to clear the sort.

A row is named by its [row header](#row-headers), else by its first column. Set `translateWithId` for the texts.

| Key | Does |
| --- | --- |
| `Enter` or `Space` on a handle | Opens the menu |
| `Escape` while dragging | Puts the row back |

## Edit rows

Set `editable` on a header to `"text"` or `"number"` to let people correct a row where it is. The Edit button at the end of a row, or a press on one of its editable cells, puts fields in place of the text. Nothing else moves.

The table keeps what people change in `changes`, by row id and column key, and never writes to `rows`. A changed cell has a mark in its corner, and Undo brings back the saved row. Bind to `changes`, save them together, then set it to `{}`. Sorting and filtering use the saved values, so a row stays where it is while someone edits it. Totals on group headings count the changes, so groups sorted by a total can look out of order until the changes are saved.

<FileSource src="/framed/DataTable/DataTableEditRows" />

`validateRow` gets a row with its changes and returns a message for each column that has a problem. The table asks when people leave the row, and shows the message below it. A draft with a problem stays in `changes`, so check the rows again before you save. A number that can't be read, such as "1,5" in English, keeps its row open.

For something people should know that doesn't stop them, return `{ warn: "…" }` for the column instead of a string. The row closes as usual and the message stays below it while the row has changes. Use it when someone else changed the same value: what people typed wins, and Undo takes the new one.

| Key | Does |
| --- | --- |
| `Tab` | Goes to the next field, then to Keep and Cancel |
| `Enter` in a field | Keeps the changes, or goes to the field with a problem |
| `Escape` | Drops this edit. Earlier changes to the row stay |

- **Your own field:** set `editable: true` and put the field in the `editCell` slot. Give it `size`, `labelText`, `invalid` and `describedBy` from the slot, and call `set` with each new value.
- **Numbers** in a `kind: "number"` column use the column's `format` and the table's `locale`.
- **Rows that are closed** to changes go in `nonEditableRowIds`.
- **Open a row** from the page, such as the first one with a problem, with `editingRowId`.

Leave `priority` off an editable column, as a column that has no room shows no field. A table with `virtualize` can't be edited.

For a list where people also add and delete rows before one save, see [Names and values](/names-and-values).

## Compare rows

To choose between a few rows with many fields, show them as columns with the fields as rows. This recipe turns two to four selected rows into a second table with `rowHeader` and `groupBy`.

| Do | Why |
| :-- | :-- |
| Say on the button what is missing, such as "Select 1 more to compare" | A disabled button alone doesn't say how to enable it |
| Set the values that differ in heavier text | A fill looks like selected rows, and covers most of the table when most fields differ |
| Compare again when a row is removed, and move focus to the next remove button | The button that had focus is gone |

<FileSource src="/framed/DataTable/DataTableCompareRows" />

## Totals that open

A table of totals always raises the same question: what is in this number? Make each total a link that opens the rows it is made of, in the same place, down to the single record.

| Do | Why |
| :--- | :--- |
| Make every total a [Link](/components/Link), also in the footer, underlined in the text color | It opens in a new tab like any other link. Forty blue numbers would be louder than the data |
| Don't link the total of everything shown | It would open the same rows |
| Say in the title what is shown, with the number of rows and the sum | The sum equals the total that was opened, so people see that nothing is missing |
| Show the time of the data next to the sum, and ask the server for the rows as of that time | New records that arrive in between would make the rows and the total disagree |
| Keep the path in the address | Back, Forward and a copied link work |
| Going in, focus the title | A screen reader says what opened |
| Going back, focus the total that was opened | People continue where they were, also after two steps |

The example splits regions into services and services into charges, and a year into quarters and months. It keeps the path with `queryParam`, whose `replace` option adds a history entry here. Select an amount to open it.

<FileSource src="/framed/DataTable/DataTableOpenTotal" />

For a page with facts and a chart around such a table, see [Report](/report).

## Sizes

Set `size` to control row height. The default is 48px.

Carbon v11's row heights also work: `"xs"`, `"sm"`, `"md"` and `"xl"` render as compact, short, medium and tall, and `"lg"` is the 48px default.

### Medium

Set `size="medium"` for standard row height.

<DataTable size="medium"
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

### Tall

Set `size="tall"` for increased row height.

<DataTable size="tall"
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

### Short

Set `size="short"` for compact row height.

<DataTable size="short"
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

### Compact

Set `size="compact"` for minimal row height.

<DataTable size="compact"
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

### Density toggle

Compose `ToolbarDensity` in the toolbar for a menu that picks the row height. It binds `size`, so pass the same value to the `DataTable`, and the toolbar's own height follows the picked size. This is the recommended pattern for letting users control the table's row height themselves.

Set `sizes` to offer a subset of the four row heights. Set `icon` to render a custom trigger icon in place of the default.

<FileSource src="/framed/DataTable/DataTableDensity" />

## Sorting

Set `sortable` to enable column sorting.

### Sortable columns

Set `sortable` to `true` to enable column sorting. Disable sorting on specific columns by setting `sort: false` in the header object.

When a sortable header is clicked, the table dispatches a cancelable `sort` event with `event.detail` shaped like `{ key, direction }`. The detail key is the header key (or null when unsorted); direction is `"none"`, `"ascending"`, or `"descending"`. Listen with `on:sort`.

After the sort changes, the table announces the result once from a visually hidden status region, for example "Sorted by Name, ascending". The sort it mounts with is not announced. Override the text with `sortStatusText`, which receives the header, the direction, and a list of every sorted column.

<DataTable sortable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol", sort: false },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
  on:sort={(e) => console.log(e.detail.key, e.detail.direction)}
/>

### Per-column opt-in

`sort` also works the other way: set `sort: true` on individual headers to opt them into sorting when the table itself is not `sortable`, rather than setting table-level `sortable` and disabling every other column with `sort: false`.

In this incident table, row order reflects severity and should not be disturbed by sorting most columns, but "Last updated" still benefits from a sortable column to find the most (or least) recently touched incident.

<DataTable
  headers="{[
    { key: 'id', value: 'Incident' },
    { key: 'severity', value: 'Severity' },
    { key: 'owner', value: 'Owner' },
    { key: 'updated', value: 'Last updated', sort: true }
  ]}"
  rows="{[
    { id: 'INC-142', severity: 'Critical', owner: 'Priya', updated: '2025-03-05' },
    { id: 'INC-139', severity: 'High', owner: 'Marcus', updated: '2025-03-04' },
    { id: 'INC-137', severity: 'High', owner: 'Priya', updated: '2025-03-02' },
    { id: 'INC-128', severity: 'Medium', owner: 'Jae', updated: '2025-02-28' }
  ]}"
/>

### Server-side

When rows and sort order come from an API, the canonical order is usually defined on the server (collation, nullable fields, joined columns, security filters). Set `externalSort` so the table renders `rows` in the order given. The headers still show `sortKey` and `sortDirection`, and a header click still updates both and dispatches `sort`, so read them to build the request.

Without `externalSort`, the table sorts the rows it receives again. A server page that arrives sorted by code point (`Zebra`, `apple`) is shown re-ordered by the client's collation (`apple`, `Zebra`), and the indicator no longer matches the data.

| Do | Why |
| --- | --- |
| Pass only the current page as `rows` and bind `page` and `pageSize` on `Pagination`. | `pageSize` on `DataTable` slices `rows` client side. A 3-row response with `page` 2 and `pageSize` 3 renders no rows. |
| Reset `page` to 1 in `on:sort`. | The new order has a different first page, and page 5 of the old order may not exist. |
| Bind `sortKey` and `sortDirection` and fetch from them in a `$:` statement. | The headers and the request read the same state, so the indicator always names the order the server applied. |
| Leave `sort` and `header.sort` unset. | `externalSort` never calls them. |
| Give each request an id and keep only the newest response. Set `aria-busy` while one runs. | A slow response for an older sort can arrive after a newer one and replace its rows. |

The framed example simulates a request with `setTimeout`. It sorts names by code point, which differs from the browser's collation.

<FileSource src="/framed/DataTable/DataTableExternalSort" />

### Sort always

Sortable columns support three directions: none (unsorted, original row order), ascending, and descending. Clicking a column header cycles through them in order.

By default, a third click on a sorted column unsorts it (none restores the original row order).

Set `sortAlways` to `true` to skip the unsorted state so the column always remains sorted. The first click sorts ascending; subsequent clicks alternate ascending and descending (no unsorted state).

<DataTable sortable sortAlways
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
/>

### Per-column sort always

Use `sortAlways` on individual headers to control which columns allow unsorting. In this transaction log, the Date column always stays sorted (chronological order is required for audit trails), while Amount and Status can be unsorted.

<DataTable sortable title="Recent transactions"
  headers="{[
    { key: 'date', value: 'Date', sortAlways: true },
    { key: 'description', value: 'Description' },
    { key: 'amount', value: 'Amount' },
    { key: 'status', value: 'Status', sortAlways: false }
  ]}"
  rows="{[
    { id: '1', date: '2025-03-05', description: 'Cloud hosting', amount: 149.00, status: 'Paid' },
    { id: '2', date: '2025-03-04', description: 'Domain renewal', amount: 12.99, status: 'Paid' },
    { id: '3', date: '2025-03-03', description: 'API subscription', amount: 49.00, status: 'Pending' },
    { id: '4', date: '2025-03-02', description: 'SSL certificate', amount: 0, status: 'Paid' },
    { id: '5', date: '2025-03-01', description: 'Backup storage', amount: 24.50, status: 'Failed' }
  ]}"
/>

### Custom display and sort

Use display and sort functions in headers to customize cell rendering and sorting.

<DataTable sortable title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "cost", value: "Cost", display: (cost) => cost + " €" },
    {
      key: "expireDate",
      value: "Expire date",
      display: (date) => new Date(date).toLocaleString(),
      sort: (a, b) => new Date(a) - new Date(b),
    },
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      cost: 100,
      expireDate: "2020-10-21",
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      cost: 200,
      expireDate: "2020-09-10",
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      cost: 150,
      expireDate: "2020-11-24",
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      cost: 250,
      expireDate: "2020-12-01",
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      cost: 550,
      expireDate: "2021-03-21",
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      cost: 400,
      expireDate: "2020-11-14",
    },
  ]}"
/>

### Top-level sort

Define a default comparator for all sortable columns with top-level `sort`. Per-header sort functions take precedence. The comparator receives `(a, b, { key, ascending, row_a, row_b })`, enabling key-aware and row-level sorting logic.

<FileSource src="/framed/DataTable/DataTableSortProp" />

### Nested values

Access nested object properties using dot notation in the header key.

<DataTable sortable title="Load balancers" description="Your organization's active load balancers."
           headers="{[
    { key: "name", value: "Name" },
    { key: "network.protocol", value: "Protocol" },
    { key: "network.port", value: "Port" },
    { key: "cost", value: "Cost", display: (cost) => cost + " €" },
    {
      key: "expireDate",
      value: "Expire date",
      display: (date) => new Date(date).toLocaleString(),
      sort: (a, b) => new Date(a) - new Date(b),
    },
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      network: {
        protocol: "HTTP",
        port: 3000,
      },
      cost: 100,
      expireDate: "2020-10-21",
    },
    {
      id: "b",
      name: "Load Balancer 1",
      network: {
        protocol: "HTTP",
        port: 443,
      },
      cost: 200,
      expireDate: "2020-09-10",
    },
    {
      id: "c",
      name: "Load Balancer 2",
      network: {
        protocol: "HTTP",
        port: 80,
      },
      cost: 150,
      expireDate: "2020-11-24",
    },
    {
      id: "d",
      name: "Load Balancer 6",
      network: {
        protocol: "HTTP",
        port: 3000,
      },
      cost: 250,
      expireDate: "2020-12-01",
    },
    {
      id: "e",
      name: "Load Balancer 4",
      network: {
        protocol: "HTTP",
        port: 443,
      },
      cost: 550,
      expireDate: "2021-03-21",
    },
    {
      id: "f",
      name: "Load Balancer 5",
      network: {
        protocol: "HTTP",
        port: 80,
      },
      cost: 400,
      expireDate: "2020-11-14",
    },
  ]}"
/>

### Programmatic

Control sorting programmatically with `sortKey` and `sortDirection`. Set sortKey to a valid header key and sortDirection to "none", "ascending", or "descending".

<FileSource src="/framed/DataTable/DataTableProgrammaticSorting" />

### Several columns

Bind `sortBy` to a list of columns to sort by more than one. Rows that are equal in the first column go by the next. Start with `[]` for a table that isn't sorted. With `sortBy` set, `sortKey` and `sortDirection` have no effect.

Two or more sorted columns show their place next to the arrow. A click on a header sorts by that column only. With Shift, a click, Enter or Space adds the column, or changes its direction in place.

A finger has no Shift key, so add `ToolbarSortBy` to the `Toolbar`. Its panel lists the sorted columns, and people can add, turn, move and remove them. Set `columnTypes` for a column whose values don't tell what they are, such as dates in strings, so that its directions read "Oldest first" and "Newest first".

<FileSource src="/framed/DataTable/DataTableSortBy" />

### Several columns from a server

With `externalSort`, build the request from `sortBy`. In the `sort` event, `event.detail.sortBy` has every column, and `key` and `direction` are those of the first.

<FileSource src="/framed/DataTable/DataTableSortByServer" />

## Pagination

Combine the table with Pagination.

### Page bindings

Bind pageSize and page on Pagination and pass them to the data table.

<FileSource src="/framed/DataTable/DataTablePagination" />

### Matching size

Match Pagination size to DataTable size for consistent heights. Pair a short table with small (sm) pagination.

<DataTable size="short" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    { id: "a", name: "Load Balancer 3", protocol: "HTTP", port: 3000, rule: "Round robin" },
    { id: "b", name: "Load Balancer 1", protocol: "HTTP", port: 443, rule: "Round robin" },
    { id: "c", name: "Load Balancer 2", protocol: "HTTP", port: 80, rule: "DNS delegation" },
  ]}"
/>
<Pagination size="sm" totalItems={3} pageSizes={[10, 15, 20]} />

Pair a tall table with large (lg) pagination.

<DataTable size="tall" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    { id: "a", name: "Load Balancer 3", protocol: "HTTP", port: 3000, rule: "Round robin" },
    { id: "b", name: "Load Balancer 1", protocol: "HTTP", port: 443, rule: "Round robin" },
    { id: "c", name: "Load Balancer 2", protocol: "HTTP", port: 80, rule: "DNS delegation" },
  ]}"
/>
<Pagination size="lg" totalItems={3} pageSizes={[10, 15, 20]} />

Pair a compact table with extra small (xs) pagination.

<DataTable size="compact" title="Load balancers" description="Your organization's active load balancers."
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    { id: "a", name: "Load Balancer 3", protocol: "HTTP", port: 3000, rule: "Round robin" },
    { id: "b", name: "Load Balancer 1", protocol: "HTTP", port: 443, rule: "Round robin" },
    { id: "c", name: "Load Balancer 2", protocol: "HTTP", port: 80, rule: "DNS delegation" },
  ]}"
/>
<Pagination size="xs" totalItems={3} pageSizes={[10, 15, 20]} />

## Empty column (overflow menu)

Set `empty: true` in a header to create an empty column—for overflow menus without a header label. Its `value` stays visually hidden and names the column for screen readers.

<FileSource src="/framed/DataTable/DataTableAppendColumns" />

## Delete with undo

Asking "Are you sure?" before every delete slows people down, and they soon press Delete without reading. If the server can put a row back, delete at once and offer Undo in a toast. Keep a [ConfirmModal](/components/ConfirmModal) for what can't come back.

`takeRows(rows, ids)` returns the rows that are `left`, and the `removed` ones with their places. `putRowsBack(rows, removed)` puts them back where they were, also when other rows arrived in the meantime.

| Do | Why |
| :--- | :--- |
| Move focus to the same control in the row that takes the deleted one's place | The control that had focus is gone. After the last row, use the row above it; in an empty table, a button that adds a row |
| Undo with <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="Z" /> too, one delete at a time | The toast is far from the row in the tab order. In a text field, the shortcut still undoes typing |
| Restore the checkboxes of the rows, and move focus to the first one | People continue where they were |
| Keep the toast until it's closed or something else is deleted | A timer can remove it before people reach it ([WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html)) |
| Put the rows back when the server says no, and say why | The page showed a delete that didn't happen |
| Fade a row and close its gap, and skip both with reduced motion | People see which row left. When many rows leave, only fade them |

In the example, the server refuses to delete PO-48203.

<FileSource src="/framed/DataTable/DataTableDeleteUndo" />

## Live rows

A page that adds rows to `rows` as they arrive moves the whole table down, often just as someone clicks. A changed value in the sorted column makes its row jump. Hold the rows still instead, and let people decide when they move.

| Do | Why |
| :--- | :--- |
| Change values in place, at most once a second | People can read them, however fast they arrive |
| Hold new rows behind a "Show 3 new" button in the toolbar | The rows don't move under the pointer. A row above the header would move them once |
| Hold the order, and offer "Sort again" when it's out of date | A value that changes doesn't make its row jump |
| Mark the rows that came in with a "New" tag until the next time | People can find them after the sort |
| Add a pause button that also says since when | [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) asks for a way to pause content that updates by itself |
| Move focus to the pause button after "Show" | The button that had focus is gone |
| Announce the number of new rows at most every 30 seconds, and never a changed value | A screen reader would otherwise talk without a pause |

Set `externalSort`, so that the table doesn't sort by itself. The `createLiveRows` function in this example does all of the above and has no dependencies, so copy it into your app. The example simulates a socket with `setInterval`.

<FileSource src="/framed/DataTable/DataTableLiveRows" />

## Highlighted row

Pass row ids in `highlightedRowIds` to keep a row visually highlighted. Bind each overflow menu open state to track which row is open. Highlighted rows use the `bx--data-table--highlighted-row` class, filled with the same color as a selected row, so it still stands out under the pointer. This is purely cosmetic — no `aria-*` attribute is added, so it isn't announced to screen readers. For a selection state that's also exposed to assistive technology, see [Selectable rows](#selectable-rows).

<FileSource src="/framed/DataTable/DataTableHighlightedRow" />

## Row details

Open a row's details beside the table in a slide-in [SidePanel](/components/SidePanel#slide-in), and highlight the open row. Bind `displayedRowIds` to know which row is next: it holds the ids of all rows after sorting and filtering, in order and on every page.

Mark the open row's name with `aria-current="true"` in the `cell` slot, because a highlight alone isn't announced. Give the name a link so it opens from the keyboard and in a new tab. On small screens, leave `slideIn` off so the panel covers the page and takes focus.

<FileSource src="/framed/DataTable/DataTableRowDetails" />

To keep the open row in the URL, store its id with `queryParam` and set `addHistory` to `true`. Opening a row then adds a history entry, so the browser's Back closes the details. Going from row to row replaces the entry, and closing the details goes back to the one before. In an app with a router, pass its navigation API as `push` and `replace`.

```js
const openId = queryParam("invoice", { defaultValue: "", addHistory: true });
```

## Selection

Enable row selection with checkboxes or radios, with optional batch actions.

### Checkbox

Set `selectable` to `true` for multi-select. Bind selectedRowIds to track selections. Use inputName to customize checkbox names. Hold <DocKbd label="Shift" /> while clicking a checkbox to select every row between it and the last row clicked.

<FileSource src="/framed/DataTable/SelectableDataTable" />

### Batch

Set `batchSelection` to `true` to add a checkbox for selecting all rows. The checkbox shows an indeterminate state when some rows are selected. Its id is `{id}-select-all`, from the table's `id`, and each row's checkbox is `{id}-{row.id}`, so set `id` to move focus to one, for example after an action removes the row that had it.

<FileSource src="/framed/DataTable/DataTableBatchSelection" />

### Batch (initial rows)

Use `selectedRowIds` to specify initially selected rows.

<FileSource src="/framed/DataTable/DataTableBatchSelectionInitial" />

### Actions toolbar

Add a toolbar for batch actions when rows are selected. Rows stay selected when a search or filter hides them, and an action takes them too, so the bar counts them: "3 items selected, 2 hidden". Override the text with `formatTotalSelected` on `ToolbarBatchActions`, which receives both numbers.

| Do | Why |
| :--- | :--- |
| Use batch actions for a table with a toolbar | They take the toolbar's place while rows are selected, so the rows don't move |
| Use a pinned [SelectionBar](/components/SelectionBar#selectionbar-or-batch-actions) for a table without a toolbar, or a selection outside a table | It shows the same count and actions without a toolbar to cover |

<FileSource src="/framed/DataTable/DataTableBatchSelectionToolbar" />

For an action that changes a value on every selected row, with a preview, errors, and Undo, see [Bulk edit](/bulk-edit).

### Pick rows in a dialog

To pick many rows out of hundreds, put the table in a [Tearsheet](/components/Tearsheet#flush-body) with `flush` and list what is picked beside it. Group the picked rows, so that the list stays short and one press removes a whole group. That press removes its own button too, so move the focus to the next one. Set a [`priority`](#priority-by-width) on the columns that can leave on a phone.

<FileSource src="/framed/DataTable/DataTablePickInDialog" />

When the rows come from a server page by page, use `selectAllRows` for the ones that aren't loaded, as in the next section.

### Select every row on a server

When a server sends one page of rows at a time, the header checkbox selects that page only. Offer the rest in the batch actions once the page is full: a "Select all 620" button. The table never has the ids of those rows, so keep a selection that the server can read. It is one of two objects, both safe to send as JSON:

- `{ mode: "some", ids }`: the rows people checked, on any page.
- `{ mode: "all", filters, except, total }`: every row the filters match, except the ones people cleared. `total` lets the server notice that the list has changed since.

Four functions work with it:

| Function | Returns |
| :--- | :--- |
| `selectAllRows(filters, total)` | A selection of every match |
| `countSelectedRows(selection)` | The number of selected rows, for `totalSelected` on `ToolbarBatchActions` |
| `getSelectedRowIds(selection, rows)` | The selected ids on this page, for `selectedRowIds` |
| `updateSelectedRows(selection, rows, selectedRowIds)` | The next selection after people check or clear rows on this page |

| Do | Why |
| :--- | :--- |
| Hide the offer when no more rows match than are on the page | It would select nothing new |
| End a selection of every match when a filter changes | It belongs to the filters it was made with. Rows checked by hand can stay |
| Move focus to the first action after "Select all" | The button leaves with its offer |
| Ask before the action runs, with the number of rows | Most of them are on other pages |
| Report the number of rows the server changed | It can differ from the number the page showed |

<FileSource src="/framed/DataTable/DataTableSelectAllMatching" />

### Controlled toolbar

Control the batch actions toolbar with `active`. Prevent default cancel behavior with `on:cancel`.

<FileSource src="/framed/DataTable/DataTableBatchSelectionToolbarControlled" />

### Radio

Set `radio` to `true` for single-row selection. Bind selectedRowIds to track the selected row. Use inputName to customize radio button names.

<FileSource src="/framed/DataTable/RadioSelectableDataTable" />

### Radio with batch actions

Combine `radio` with `batchSelection` to show batch actions for the selected row. The table keeps single-row selection and has no select-all checkbox, and `ToolbarBatchActions` reads the selection from the table. Cancel clears the selection.

<FileSource src="/framed/DataTable/DataTableRadioBatchActions" />

### Clearing the selection

Set `selectedRowIds` to an empty array to clear a radio selection programmatically, for example from a "Clear selection" button. Set `allowDeselect` to `true` so clicking the already-selected row also clears it.

<FileSource src="/framed/DataTable/DataTableRadioClearSelection" />

### Non-selectable

Use `nonSelectableRowIds` to prevent selection of specific rows.

<FileSource src="/framed/DataTable/DataTableNonSelectableRows" />

## Expansion

Set `expandable` to reveal additional content per row.

### Expandable rows

Set `expandable` to `true` to make rows expandable. Use `expandedRow` to customize expanded content.

<DataTable expandable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <svelte:fragment slot="expandedRow" let:row>
    <pre>{JSON.stringify(row, null, 2)}</pre>
  </svelte:fragment>
</DataTable>

### Nested tables

Render a `DataTable` inside `expandedRow` to show related rows. Its container gets a distinct background so it reads as nested content instead of more rows of the parent table.

<FileSource src="/framed/DataTable/DataTableExpandableNestedTable" />

For rows that nest and share the parent's columns, use [TreeViewGrid](/components/TreeViewGrid).

### Custom widths

Setting `width` on a header keeps the expand column at its usual size.

<DataTable expandable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port", width: "72px" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <svelte:fragment slot="expandedRow" let:row>
    <pre>{JSON.stringify(row, null, 2)}</pre>
  </svelte:fragment>
</DataTable>

### Custom icon

Use the `expandIcon` slot to customize the expand/collapse icon. The slot receives expanded (whether the row is expanded), row (the row data, or undefined for the header expand-all button), and props (with aria-hidden and class to spread onto your icon).

<FileSource src="/framed/DataTable/DataTableExpandIcon" />

### Non-expandable

Use `nonExpandableRowIds` to prevent expansion of specific rows.

<FileSource src="/framed/DataTable/DataTableNonExpandableRows" />

### Zebra

Combine expandable rows with zebra striping.

<FileSource src="/framed/DataTable/DataTableExpandableZebra" />

### Compact

Set `size="compact"` for expandable rows with minimal height.

<DataTable size="compact" expandable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <svelte:fragment slot="expandedRow" let:row>
    <pre>{JSON.stringify(row, null, 2)}</pre>
  </svelte:fragment>
</DataTable>

### Short

Set `size="short"` for expandable rows with compact height.

<DataTable size="short" expandable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <svelte:fragment slot="expandedRow" let:row>
    <pre>{JSON.stringify(row, null, 2)}</pre>
  </svelte:fragment>
</DataTable>

### Tall

Set `size="tall"` for expandable rows with increased height.

<DataTable size="tall" expandable
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <svelte:fragment slot="expandedRow" let:row>
    <pre>{JSON.stringify(row, null, 2)}</pre>
  </svelte:fragment>
</DataTable>

### Batch

Set `batchExpansion` to `true` to expand and collapse all rows at once.

<DataTable batchExpansion
  headers="{[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" }
  ]}"
  rows="{[
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin"
    },
    {
      id: "e",
      name: "Load Balancer 4",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin"
    },
    {
      id: "f",
      name: "Load Balancer 5",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation"
    },
  ]}"
>
  <svelte:fragment slot="expandedRow" let:row>
    <pre>{JSON.stringify(row, null, 2)}</pre>
  </svelte:fragment>
</DataTable>

### With selection

Combine `batchExpansion` and `batchSelection` for expandable, selectable tables.

<FileSource src="/framed/DataTable/DataTableExpandableSelectable" />

### With radio selection

Combine `batchExpansion` and `radio` for expandable tables with single-row selection.

<FileSource src="/framed/DataTable/DataTableExpandableRadioSelectable" />

## Translations

Replace the names of the expand and select controls with `translateWithId`. The controls of a row get its name in `params.name`, from its [row header](#row-headers), else its first column. The header of a select column without a checkbox also uses `selectRow`, with no name. Sort button names use `tableHeaderTranslateWithId`.

<DataTable
  expandable
  batchExpansion
  selectable
  batchSelection
  translateWithId={(id, { name } = {}) => ({
    expandAll: "Expandir todas las filas",
    collapseAll: "Contraer todas las filas",
    expandRow: `Expandir fila, ${name}`,
    collapseRow: `Contraer fila, ${name}`,
    expandColumn: "Expandir filas",
    selectAll: "Seleccionar todas las filas",
    selectRow: name ? `Seleccionar fila, ${name}` : "Seleccionar fila",
    expandAllGroups: "Expandir todos los grupos",
    collapseAllGroups: "Contraer todos los grupos",
    noGroup: "Sin grupo",
  })[id]}
  headers="{[
    { key: "name", value: "Nombre" },
    { key: "port", value: "Puerto" }
  ]}"
  rows="{[
    { id: "a", name: "Balanceador 3", port: 3000 },
    { id: "b", name: "Balanceador 1", port: 443 }
  ]}"
>
  <svelte:fragment slot="expandedRow" let:row>
    Puerto {row.port}
  </svelte:fragment>
</DataTable>

## Events

Listen for clicks and hovers on headers, rows, and cells—for example, to open a detail view when a row is clicked. For the sortable header's cancelable `sort` event, see [Sorting](#sortable-columns).

### Row and cell clicks

`click:row` fires when a row is clicked and `click:cell` fires for the specific cell, with `event.detail.target`/`currentTarget` identifying what was clicked. `click:header` fires for header cells. A generic `click` event also fires alongside each of these, with whichever of `header`, `row`, or `cell` applies to that click.

<DataTable
  headers={[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
  ]}
  rows={[
    { id: "a", name: "Load Balancer 3", protocol: "HTTP", port: 3000 },
    { id: "b", name: "Load Balancer 1", protocol: "HTTP", port: 443 },
    { id: "c", name: "Load Balancer 2", protocol: "HTTP", port: 80 },
  ]}
  on:click:row={(e) => console.log("click:row", e.detail.row)}
  on:click:cell={(e) => console.log("click:cell", e.detail.cell)}
  on:click:header={(e) => console.log("click:header", e.detail.header)}
/>

### Row hover

`mouseenter:row` and `mouseleave:row` fire when the pointer enters or leaves a row, with the row data as `event.detail`.

<DataTable
  headers={[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
  ]}
  rows={[
    { id: "a", name: "Load Balancer 3", protocol: "HTTP", port: 3000 },
    { id: "b", name: "Load Balancer 1", protocol: "HTTP", port: 443 },
    { id: "c", name: "Load Balancer 2", protocol: "HTTP", port: 80 },
  ]}
  on:mouseenter:row={(e) => console.log("mouseenter:row", e.detail)}
  on:mouseleave:row={(e) => console.log("mouseleave:row", e.detail)}
/>

## Skeleton

Show a loading state with `DataTableSkeleton`.

### Loading state

Use the data table skeleton in place of a table whose headers are not known yet. When they are, set [`loading`](#loading) on the table instead.

<DataTableSkeleton />

### Headers and rows

Specify headers and row count for the skeleton.

<DataTableSkeleton headers={["Name", "Protocol", "Port", "Rule"]} rows={10} />

### Object headers

Pass header objects to customize the skeleton.

<DataTableSkeleton headers={[{ value: "Name" }, {value: "Protocol"}, {value:"Port"}, { value: "Rule"}]} rows={10} />

### Empty header

Add an empty header column with `empty: true`. As in `DataTable`, its `value` stays visually hidden.

<DataTableSkeleton headers={[{ value: "Name" }, {value: "Protocol"}, {value:"Port"}, { value: "Rule"}, { empty: true, value: "Actions" }]} rows={10} />

### No header or toolbar

Hide the header and toolbar in the skeleton.

<DataTableSkeleton showHeader={false} showToolbar={false} />

### Medium

Set `size="medium"` to explicitly match the default `DataTable` row height.

<DataTableSkeleton showHeader={false} showToolbar={false} size="medium" />

### Tall

Set `size="tall"` for a taller skeleton.

<DataTableSkeleton showHeader={false} showToolbar={false} size="tall" />

### Short

Set `size="short"` for a shorter skeleton.

<DataTableSkeleton showHeader={false} showToolbar={false} size="short" />

### Compact

Set `size="compact"` for a minimal skeleton.

<DataTableSkeleton showHeader={false} showToolbar={false} size="compact" />