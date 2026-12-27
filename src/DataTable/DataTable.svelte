<script context="module">
  import { sameArrayItems } from "../utils/array-set-ops.js";
  import { deepEqual } from "../utils/deep-equal.js";

  /** @type {Record<string, string>} */
  const alignClasses = {
    start: "bx--table-column--align-start",
    end: "bx--table-column--align-end",
  };

  /**
   * @param {{ kind?: string; columnAlign?: string }} column
   * @param {{ class: string } | undefined} pin
   * @returns {string | undefined}
   */
  function columnClass({ kind, columnAlign }, pin) {
    const align =
      kind === "number"
        ? "bx--table-column--number"
        : columnAlign && alignClasses[columnAlign];
    return joinClasses(align, pin?.class);
  }

  /** @param {...(string | undefined)} styles */
  function joinStyles(...styles) {
    return styles.filter(Boolean).join("; ") || undefined;
  }

  // The columns before the table's own. No `header.key` is likely to match.
  const REORDER = "#reorder";
  const DECORATOR = "#decorator";
  const EXPAND = "#expand";
  const SELECTION = "#selection";
  // The one after them, which goes along as an empty header.
  const EDIT = "#edit";

  /**
   * Their widths in the stylesheet, before they're measured.
   * @type {Record<string, string>}
   */
  const LEADING_WIDTHS = {
    [REORDER]: "2.5rem",
    [DECORATOR]: "1rem",
    [EXPAND]: "2.5rem",
    [SELECTION]: "2.5rem",
  };

  /**
   * Join class names, skipping empty values.
   * @param {...(string | undefined)} parts
   * @returns {string | undefined}
   */
  function joinClasses(...parts) {
    return parts.filter(Boolean).join(" ") || undefined;
  }

  /**
   * The text in `node`, with a space where one element's text ends and
   * another's starts, so a title and a subtitle don't run together.
   * `textContent` joins them with none, and `innerText` needs layout.
   * @param {HTMLElement} node
   * @returns {string}
   */
  function readableText(node) {
    let text = "";
    /** @type {Node | null} */
    let prevParent = null;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const current = walker.currentNode;
      if (current.parentNode !== prevParent) text += " ";
      text += current.nodeValue ?? "";
      prevParent = current.parentNode;
    }
    return text.replace(/\s+/g, " ").trim();
  }

  /**
   * Whether `next` describes the same row values as `prev`. Unlike
   * `rowsEqual` (used by `ToolbarSearch`), a same-reference element does NOT
   * count as equal: `rowsEqual` short-circuits per element on `rowA ===
   * rowB`, so `rows[0].name = "x"; rows = [...rows]` (a legitimate in-place
   * edit copied into a new array) would read as unchanged even though row 0
   * moved. Here, only an array of entirely DIFFERENT objects that are each
   * value-equal to their predecessor counts as unchanged; any same-reference
   * element means it could have been mutated in place, so fall through and
   * redo the work, matching today's behavior.
   * @param {ReadonlyArray<{ id: unknown }>} prev
   * @param {ReadonlyArray<{ id: unknown }>} next
   * @returns {boolean}
   */
  function rowsUnchanged(prev, next) {
    if (prev === next) return true;
    if (prev.length !== next.length) return false;

    // Fast path: bail on the first id mismatch before paying for deep compares.
    for (let i = 0; i < prev.length; i++) {
      if (prev[i]?.id !== next[i]?.id) return false;
    }

    for (let i = 0; i < prev.length; i++) {
      if (prev[i] === next[i]) return false;
      if (!deepEqual(prev[i], next[i])) return false;
    }

    return true;
  }

  /**
   * Whether two cell records map the same row ids to the same cell arrays.
   * @param {Record<string, unknown>} a
   * @param {Record<string, unknown>} b
   */
  function sameCellRecords(a, b) {
    const keys = Object.keys(a);
    if (keys.length !== Object.keys(b).length) return false;
    for (const key of keys) {
      if (a[key] !== b[key]) return false;
    }
    return true;
  }

  /**
   * @param {ReadonlyArray<{ id: unknown }> | undefined} a
   * @param {ReadonlyArray<{ id: unknown }> | undefined} b
   */
  function paintedRowListChanged(a, b) {
    if (a === b) return false;
    if (!a || !b || a.length !== b.length) return true;
    for (let i = 0; i < a.length; i++) {
      if (a[i].id !== b[i].id) return true;
    }
    return false;
  }
</script>

<script>
  /**
   * @template {DataTableRow} [Row=DataTableRow]
   */

  /** @typedef {any} DataTableValue */

  /** @typedef {import("./column-filters.js").DataTableFilter} DataTableFilter */

  /** @typedef {"expandAll" | "collapseAll" | "expandRow" | "collapseRow" | "expandColumn" | "selectAll" | "selectRow" | "expandAllGroups" | "collapseAllGroups" | "noGroup" | "reorderColumn" | "reorderRow" | "reorderRows" | "reorderClearSort" | "moveHeading" | "moveUp" | "moveDown" | "moveToTop" | "moveToBottom" | "moveToPosition" | "movePosition" | "movePositionHint" | "movePositionInvalid" | "moveSubmit" | "moveCancelButton" | "moveCanceled" | "rowMoved" | "editColumn" | "editRow" | "keepRowEdit" | "cancelRowEdit" | "undoRowEdit" | "cellWas" | "cellWasEmpty"} DataTableTranslationId */

  /** @typedef {{ name?: string; count?: number; position?: number; total?: number; value?: string }} DataTableTranslationParams */

  /**
   * @template [Id=any]
   * @typedef {{ id: Id; [key: string]: DataTableValue; }} DataTableRow
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {(
   *   [keyof import('./data-table-utils.d.ts').KeysWithoutIndexSignature<Row>] extends [never]
   *     ? import('./data-table-utils.d.ts').PropertyPath<Row>
   *     : keyof import('./data-table-utils.d.ts').KeysWithoutIndexSignature<Row> extends "id"
   *       ? import('./data-table-utils.d.ts').PropertyPath<Row>
   *       : Row extends DataTableRow
   *         ? import('./data-table-utils.d.ts').PropertyPathIgnoringIndexSignatures<Row>
   *         : import('./data-table-utils.d.ts').PropertyPath<Row>
   * )} DataTableKey Path keys for sort, headers, and cells; mirrors PropertyPath / PropertyPathIgnoringIndexSignatures in ./data-table-utils.d.ts.
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {import('./data-table-utils.d.ts').DataTableSortValue<Row>} DataTableSortValue
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {object} DataTableEmptyHeader
   * @property {DataTableKey<Row> | (string & {})} key
   * @property {true} empty - Whether the header is empty
   * @property {DataTableValue} [value] - Name of the column for screen readers. Visually hidden. Without it, the header has no accessible name.
   * @property {(item: DataTableValue, row: Row) => DataTableValue} [display]
   * @property {boolean | ((a: DataTableSortValue<Row>, b: DataTableSortValue<Row>) => number)} [sort] - `false` disables sorting for this column even when the table is sortable; `true` enables it even when the table is not; a comparator both enables sorting and provides it. Unset inherits the table-level `sortable`.
   * @property {boolean} [sortAlways] - Override table-level sortAlways for this column
   * @property {(value: DataTableValue, filter: DataTableFilter, row: Row) => boolean} [matches] - Replaces how a filter in `filters` matches this column's value. A `negated` filter leaves out what it returns `true` for.
   * @property {boolean} [columnMenu] - Whether the column menu is enabled
   * @property {boolean} [columnHidden] - Whether the column is skipped in render while remaining in `headers`
   * @property {number} [priority] - When the column leaves if the table has no room for every column: the highest number leaves first. Without it the column stays. The table measures its own width, not the window's.
   * @property {string} [group] - Name of the group the column is in. Neighbors with the same `group` share a heading above them.
   * @property {string} [width]
   * @property {string} [minWidth] - Also the narrowest that the reader can make the column, when it's in `px` or `rem`
   * @property {string | number} [maxWidth] - The widest that the reader can make the column, in `px` or `rem`. A number is in pixels. Defaults to 1600.
   * @property {boolean} [columnResizable] - Override the table's `resizable` for this column
   * @property {"start" | "end"} [columnPinned] - Keep the column in view at an edge of the table while the rest scrolls. The column shows at that edge, wherever it is in `headers`. Give it a `width`.
   * @property {number} [print] - Width of the column on paper, in pixels. Defaults to 104. The table needs `print`.
   * @property {"start" | "end"} [columnAlign] - Horizontal alignment of the column header and cells. Logical, so `end` is the right edge in LTR and the left edge in RTL. Defaults to `"start"`.
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {object} DataTableNonEmptyHeader
   * @property {DataTableKey<Row>} key
   * @property {false} [empty]
   * @property {DataTableValue} value
   * @property {(item: DataTableValue, row: Row) => DataTableValue} [display]
   * @property {boolean | ((a: DataTableSortValue<Row>, b: DataTableSortValue<Row>) => number)} [sort] - `false` disables sorting for this column even when the table is sortable; `true` enables it even when the table is not; a comparator both enables sorting and provides it. Unset inherits the table-level `sortable`.
   * @property {boolean} [sortAlways] - Override table-level sortAlways for this column
   * @property {"list" | "number" | "date" | "text"} [filter] - The form that a `TableColumnFilter` in the column's menu shows: check boxes with the column's values, a range of numbers or dates, or a text field.
   * @property {(value: DataTableValue, filter: DataTableFilter, row: Row) => boolean} [matches] - Replaces how a filter in `filters` matches this column's value. A `negated` filter leaves out what it returns `true` for.
   * @property {boolean} [columnMenu] - Whether the column menu is enabled
   * @property {boolean} [columnHidden] - Whether the column is skipped in render while remaining in `headers`
   * @property {number} [priority] - When the column leaves if the table has no room for every column: the highest number leaves first. Without it the column stays. The table measures its own width, not the window's.
   * @property {string} [group] - Name of the group the column is in. Neighbors with the same `group` share a heading above them.
   * @property {string} [width]
   * @property {string} [minWidth] - Also the narrowest that the reader can make the column, when it's in `px` or `rem`
   * @property {string | number} [maxWidth] - The widest that the reader can make the column, in `px` or `rem`. A number is in pixels. Defaults to 1600.
   * @property {boolean} [columnResizable] - Override the table's `resizable` for this column
   * @property {"start" | "end"} [columnPinned] - Keep the column in view at an edge of the table while the rest scrolls. The column shows at that edge, wherever it is in `headers`. Give it a `width`.
   * @property {number} [print] - Width of the column on paper, in pixels. Defaults to 104. The table needs `print`.
   * @property {"start" | "end"} [columnAlign] - Horizontal alignment of the column header and cells. Logical, so `end` is the right edge in LTR and the left edge in RTL. Defaults to `"start"`.
   * @property {"number"} [kind] - `"number"` puts the header and cells at the right edge in both directions, writes numbers in the table's `locale`, and shows a dash for `null` and `undefined`. `columnAlign` has no effect with it. `display` and the `cell` slot replace the text.
   * @property {Intl.NumberFormatOptions} [format] - How a `kind: "number"` column writes its numbers. Thousands are separated in every locale unless you set `useGrouping`.
   * @property {"text" | "number" | true} [editable] - Let the reader change the column's values, in a text or a number field. `true` leaves the field to the `editCell` slot. Has no effect with `virtualize`.
   * @property {"sum" | "average" | "min" | "max" | ((rows: ReadonlyArray<Row>) => DataTableValue)} [summary] - With `groupBy`, the column's total on each group's heading. `display` formats it, called without a row.
   */

  /**
   * A column under a key that isn't one of `Row`'s. Its cells come from
   * `display`, such as a total, or from the `cell` slot, such as a link.
   * It has no value to sort by.
   * @template [Row=DataTableRow]
   * @typedef {object} DataTableComputedHeader
   * @property {string & {}} key
   * @property {false} [empty]
   * @property {DataTableValue} value
   * @property {(item: DataTableValue, row: Row) => DataTableValue} [display]
   * @property {false} sort - A computed column has no value to sort by.
   * @property {undefined} [editable] - A computed column has no value to change.
   * @property {"list" | "number" | "date" | "text"} [filter] - The form that a `TableColumnFilter` in the column's menu shows: check boxes with the column's values, a range of numbers or dates, or a text field.
   * @property {(value: DataTableValue, filter: DataTableFilter, row: Row) => boolean} [matches] - Replaces how a filter in `filters` matches this column's value. A `negated` filter leaves out what it returns `true` for.
   * @property {boolean} [columnMenu] - Whether the column menu is enabled
   * @property {boolean} [columnHidden] - Whether the column is skipped in render while remaining in `headers`
   * @property {number} [priority] - When the column leaves if the table has no room for every column: the highest number leaves first. Without it the column stays. The table measures its own width, not the window's.
   * @property {string} [group] - Name of the group the column is in. Neighbors with the same `group` share a heading above them.
   * @property {string} [width]
   * @property {string} [minWidth] - Also the narrowest that the reader can make the column, when it's in `px` or `rem`
   * @property {string | number} [maxWidth] - The widest that the reader can make the column, in `px` or `rem`. A number is in pixels. Defaults to 1600.
   * @property {boolean} [columnResizable] - Override the table's `resizable` for this column
   * @property {"start" | "end"} [columnPinned] - Keep the column in view at an edge of the table while the rest scrolls. The column shows at that edge, wherever it is in `headers`. Give it a `width`.
   * @property {number} [print] - Width of the column on paper, in pixels. Defaults to 104. The table needs `print`.
   * @property {"start" | "end"} [columnAlign] - Horizontal alignment of the column header and cells. Logical, so `end` is the right edge in LTR and the left edge in RTL. Defaults to `"start"`.
   * @property {"number"} [kind] - `"number"` puts the header and cells at the right edge in both directions, writes numbers in the table's `locale`, and shows a dash for `null` and `undefined`. `columnAlign` has no effect with it. `display` and the `cell` slot replace the text.
   * @property {Intl.NumberFormatOptions} [format] - How a `kind: "number"` column writes its numbers. Thousands are separated in every locale unless you set `useGrouping`.
   * @property {"sum" | "average" | "min" | "max" | ((rows: ReadonlyArray<Row>) => DataTableValue)} [summary] - With `groupBy`, the column's total on each group's heading. `display` formats it, called without a row.
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {DataTableNonEmptyHeader<Row> | DataTableComputedHeader<Row> | DataTableEmptyHeader<Row>} DataTableHeader
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {object} DataTablePrintOptions
   * @property {string} [title] - Title on every page. Defaults to the `title` of the table.
   * @property {string} [about] - What the reader needs to know about the rows, such as the filters and the date. Shown after the title.
   * @property {"split" | "turn"} [wide] - What to do with a table that is wider than the page. "split" prints it in parts that each start with the first column, and "turn" prints it on landscape pages. Defaults to "split".
   * @property {() => ReadonlyArray<Row> | Promise<ReadonlyArray<Row>>} [rows] - Return the rows to print, for a table that has only one page of them. `printRows()` waits for a promise. The browser's own print command can't, and prints the rows that the table has.
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {object} DataTableCell
   * @property {DataTableKey<Row> | (string & {})} key
   * @property {DataTableValue} value
   * @property {(item: DataTableValue, row: DataTableRow) => DataTableValue} [display]
   */

  /**
   * @slot {{ expanded: boolean; row: Row | undefined; props: { "aria-hidden": "true" | "false"; class: string; }; }} expandIcon
   * @slot {{ row: Row; rowSelected: boolean; }} expandedRow
   * @slot {{ header: DataTableNonEmptyHeader<Row> | DataTableComputedHeader<Row>; }} cellHeader
   * @slot {{ group: string; headers: ReadonlyArray<DataTableHeader<Row>>; }} headerGroup - Replaces the name of a column group.
   * @slot {{ row: Row; cell: DataTableCell<Row>; text: string; rowIndex: number; cellIndex: number; rowSelected: boolean; rowExpanded: boolean; }} cell - `text` is what the table would write in the cell.
   * @slot {{ row: Row; cell: DataTableCell<Row>; size: "xs" | "sm" | "md" | "lg"; labelText: string; invalid: boolean; describedBy: string | undefined; set: (value: DataTableValue) => void; }} editCell - The field of a column with `editable: true`. Call `set` with each new value.
   * @slot {{ header: DataTableHeader<Row>; index: number; }} footerCell
   * @slot {{ group: string; rows: ReadonlyArray<Row>; }} groupHeading - Replaces the name and count on the heading of a group. It names the button that collapses the group, so keep it short.
   * @slot {{ group: string; rows: ReadonlyArray<Row>; header: DataTableNonEmptyHeader<Row> | DataTableComputedHeader<Row>; value: DataTableValue; }} groupCell - Replaces a total on the heading of a group. Renders for each header with a `summary`.
   * @slot {{ header: DataTableNonEmptyHeader<Row> | DataTableComputedHeader<Row>; }} headerDecorator
   * @slot {{ header: DataTableNonEmptyHeader<Row> | DataTableComputedHeader<Row>; }} headerMenu - A menu for each column, such as `TableColumnMenu`. It shows while the header is hovered, focused or open, and always on a touch screen.
   * @slot {{ header: DataTableNonEmptyHeader<Row> | DataTableComputedHeader<Row>; }} headerBelow - A row under the column names that stays with them, such as a `ColumnProfile` for each column. It hides while the slot has no element.
   * @slot {{ row: Row; }} rowDecorator
   * @slot {{}} empty - Replaces `emptyText` in the row shown when `rows` is empty.
   * @slot {{}} noResults - Replaces `noResultsText` in the row shown when a filter matches no rows.
   * @slot {{}} loading - Replaces the skeleton rows shown until the first rows arrive.
   */

  /**
   * @event click
   * @type {object}
   * @property {DataTableHeader<Row>} [header]
   * @property {Row} [row]
   * @property {DataTableCell<Row>} [cell]
   */

  /**
   * @event click:header--expand
   * @type {object}
   * @property {boolean} expanded
   */

  /**
   * @event click:header
   * @type {object}
   * @property {DataTableHeader<Row>} header
   * @property {"ascending" | "descending" | "none"} [sortDirection] - The intended next sort direction for this click, reported regardless of whether the `sort` event was cancelled.
   * @property {EventTarget} target
   * @property {EventTarget} currentTarget
   */

  /**
   * @event click:header--select
   * @type {object}
   * @property {boolean} indeterminate
   * @property {boolean} selected
   */

  /**
   * @event click:row
   * @type {object}
   * @property {Row} row
   * @property {EventTarget} target
   * @property {EventTarget} currentTarget
   */

  /**
   * @event {Row} mouseenter:row
   * @event {Row} mouseleave:row
   */

  /**
   * @event click:row--expand
   * @type {object}
   * @property {boolean} expanded
   * @property {Row} row
   */

  /**
   * @event click:row--select
   * @type {object}
   * @property {boolean} selected
   * @property {Row} row
   */

  /**
   * A group was collapsed or expanded from its heading.
   * @event click:group
   * @type {object}
   * @property {string} group
   * @property {boolean} collapsed
   */

  /**
   * @event {{ key: null; direction: "none" } | { key: DataTableKey<Row>; direction: "ascending" | "descending" }} sort - Dispatched when a sortable column header would change the active sort. The event is cancelable: call `preventDefault()` to skip updating `sortKey` / `sortDirection` and skip client side sorting for that click (for example full server side sorting while still reading `detail.key` / `detail.direction` for your API). If not cancelled, the table applies the new sort and sorts the current `rows` client side, unless `externalSort` is set. Typical uses: server side sorting, URL or query string sync, analytics, and persisting sort preferences.
   * @property {DataTableKey<Row> | null} key - Proposed sort column (`header.key`), or `null` when the proposed `direction` is `none`.
   * @property {"ascending" | "descending" | "none"} direction - Proposed sort direction for this click (applied internally unless the event is cancelled).
   */

  /**
   * A filter was changed or removed from the table, such as in `TableFilters`.
   * The event is cancelable: call `preventDefault()` to keep `filters` as it
   * is. With `externalFilter`, request the rows of `detail.filters` here.
   * @event filter
   * @type {object}
   * @property {ReadonlyArray<DataTableFilter>} filters - Every filter after the change
   */

  /**
   * Columns with a `priority` left the table or came back, because its width
   * or its content changed.
   * @event columns
   * @type {object}
   * @property {ReadonlyArray<DataTableHeader<Row>>} shown - The columns in the table
   * @property {ReadonlyArray<DataTableHeader<Row>>} dropped - The columns that have no room
   */

  /**
   * Dispatched when the reader has made a column wider or narrower, before
   * `columnWidths` changes. Call `preventDefault()` to keep the old widths.
   * @event resize
   * @type {object}
   * @property {DataTableKey<Row> | null} key - `null` when `ToolbarColumnSettings` fitted every column, or reset them
   * @property {number | null} width - The column's new width, in pixels
   * @property {Record<string, number>} widths - The width of every column, by `header.key`
   */

  /**
   * Dispatched with `reorderable` when the reader moves rows. The table
   * doesn't change `rows` itself: set it to `detail.rows`, now or once the
   * order is saved.
   * @event row:move
   * @type {object}
   * @property {Array<Row["id"]>} ids - The rows that move, in order.
   * @property {number} index - The new place of the first one in `rows`.
   * @property {Row[]} rows - All rows in their new order.
   */

  /**
   * @event click:cell
   * @type {object}
   * @property {DataTableCell<Row>} cell
   * @property {EventTarget} target
   * @property {EventTarget} currentTarget
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {{ row: Row, rowIndex: number, selected: boolean, expanded: boolean }} DataTableRowClassArgs
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {string | ((row: DataTableRowClassArgs<Row>) => string | undefined)} DataTableRowClass
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {{ row: Row, cell: DataTableCell<Row>, rowIndex: number, cellIndex: number, selected: boolean, expanded: boolean }} DataTableCellClassArgs
   */

  /**
   * @template [Row=DataTableRow]
   * @typedef {string | ((args: DataTableCellClassArgs<Row>) => string | undefined)} DataTableCellClass
   */

  /** @restProps {div} */

  /**
   * Dispatched when the virtualized table body is scrolled near the bottom
   * (load-more signal). Not the browser's native `scrollend` (scroll stopped).
   * Only fires when `virtualize` is enabled.
   * @event {{ scrollTop: number; scrollHeight: number; clientHeight: number }} scrollend
   */

  /**
   * Specify the data table headers.
   * @type {ReadonlyArray<DataTableHeader<Row>>}
   */
  export let headers = [];

  /**
   * Specify the rows the data table should render.
   * Keys defined in `headers` are used for the row ids.
   * @type {ReadonlyArray<Row>}
   */
  export let rows = [];

  /**
   * Specify the text in the row that spans every column when `rows` is
   * empty. The `empty` slot replaces it. The default is an empty string, which
   * renders no row, so a table that loads its rows later doesn't flash a
   * message. Set it to say the table has no data.
   */
  export let emptyText = "";

  /**
   * Specify the text in the row that spans every column when a filter
   * matches no rows. The `noResults` slot replaces it. An empty string
   * renders no row.
   */
  export let noResultsText = "No results";

  /**
   * Group rows by a column key, or by the name a function returns. Each
   * group starts with a heading: its name, the number of rows and the totals
   * of the columns with a `summary`. Groups follow the order of their first
   * row in `rows`, and a sort by the same key sorts them.
   * @type {DataTableKey<Row> | ((row: Row) => string) | undefined}
   */
  export let groupBy = undefined;

  /**
   * Specify the key of the column that names each row. Its cells are row
   * headers, so a screen reader says the name along with a cell's value.
   * @type {DataTableKey<Row> | undefined}
   */
  export let rowHeader = undefined;

  /**
   * Specify the names of the collapsed groups. With `pageSize`, groups
   * don't collapse; use `virtualize` for a long table.
   * @type {ReadonlyArray<string>}
   * @bindable writable
   */
  export let collapsedGroups = [];

  /**
   * Set to `true` while the rows are requested, such as after a `sort` event
   * with `externalSort`. Before the first rows arrive, skeleton rows show, or
   * the `loading` slot. After that the current rows stay readable. Once a
   * request takes longer than 300 ms they turn paler and can't be selected.
   * To say what the table waits for, add an `InlineLoading` in the toolbar.
   */
  export let loading = false;

  /**
   * Specify the text that screen readers hear when a request takes longer
   * than a second. An empty string announces nothing.
   */
  export let loadingText = "Loading rows";

  /**
   * Specify the text that screen readers hear when the new rows of a request
   * longer than a second arrive. A sort announces its own text instead, and
   * an empty result `emptyText`. An empty string announces nothing.
   */
  export let loadedText = "Rows updated";

  /**
   * Specify the number of skeleton rows. Set it to the page size to keep the
   * table's height when the first rows arrive.
   */
  export let skeletonCount = 5;

  /**
   * Set the size of the data table.
   * Also accepts Carbon v11's row heights: `"xs"` (`"compact"`), `"sm"`
   * (`"short"`), `"md"` (`"medium"`), `"lg"` (the 48px default) and `"xl"`
   * (`"tall"`).
   * @type {"compact" | "short" | "medium" | "tall" | "xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Specify the title of the data table */
  export let title = "";

  /**
   * Specify the heading level of the title, to fit the page outline.
   * Inside a `Section`, defaults to one level below the section's heading;
   * otherwise to 4.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Specify the description of the data table */
  export let description = "";

  /**
   * Specify a custom class name for each row.
   * Provide a function to return a class name based
   * on row properties, allowing conditional classes
   * based on selected/expanded state.
   * @example
   * ```svelte
   * <DataTable rowClass={({ row, rowIndex, selected, expanded }) => {
   *   return `row-${rowIndex} ${selected ? 'selected' : ''} ${expanded ? 'expanded' : ''}`;
   * }} />
   * ```
   * @type {DataTableRowClass<Row> | undefined}
   */
  export let rowClass = undefined;

  /**
   * Set an id for the table container. The title, description, header,
   * cell and selection ids derive from it: `{id}-title` and
   * `{id}-description`, each column header `{id}-{header.key}`, the
   * select-all checkbox `{id}-select-all`, each row's checkbox or radio
   * button `{id}-{row.id}`, the expand column header `{id}-expand`, and each
   * expanded row `{id}-expandable-row-{row.id}`. White space in a column
   * key, or in the id of an expanded row, is written as its code, as in
   * `Finance_20_editor`. Slotted components draw theirs from `{id}-slot`.
   */
  export let id = useId("data-table");

  /**
   * Provide a class name for every body cell, or a function
   * that returns one based on the row, cell, and row state.
   * @example
   * ```svelte
   * <DataTable cellClass={({ cell }) => cell.key === "status" && cell.value === "Failed" ? "cell-failed" : undefined} />
   * ```
   * @type {DataTableCellClass<Row> | undefined}
   */
  export let cellClass = undefined;

  /**
   * Set to `true` or to options to print every row and column. While the
   * page prints, a plain table takes the place of this one: all the rows
   * that match the filters, in the table's order, not only the current page,
   * with the column names on each page. Cells print the text of `display`,
   * not the `cell` slot.
   * @type {boolean | DataTablePrintOptions<Row>}
   */
  export let print = false;

  /**
   * Override the text that names a part of a wide table on paper.
   * @type {(part: number, total: number) => string}
   */
  export let printPartText = (part, total) => `Part ${part} of ${total}`;

  /**
   * Specify a name attribute for the input elements
   * in a selectable data table (radio or checkbox).
   * When the table is inside a form, this name will
   * be included in the form data on submit.
   * Defaults to the table `id`.
   * @type {string | undefined}
   */
  export let inputName = undefined;

  /**
   * Specify the id of a form element outside the table to associate the
   * selection inputs with.
   * @type {string | undefined}
   */
  export let inputForm = undefined;

  /** Set to `true` to use zebra styles */
  export let zebra = false;

  /**
   * Specify a BCP 47 locale for the numbers of `kind: "number"` columns.
   * Defaults to the runtime locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Set to `true` for the sortable variant. Individual columns can opt out (or, if this is `false`, opt in) via `header.sort`. */
  export let sortable = false;

  /**
   * Specify the header key to sort by.
   * @type {DataTableKey<Row> | null}
   * @bindable writable
   */
  export let sortKey = null;

  /**
   * Specify the sort direction.
   * @type {"none" | "ascending" | "descending"}
   * @bindable writable
   */
  export let sortDirection = "none";

  /**
   * Set to `true` when `rows` already arrive in sorted order, for example
   * from a server. The headers still reflect `sortKey` and `sortDirection`,
   * and a header click still dispatches `sort` and updates both, but rows
   * render in the order given. `sort` and `header.sort` are not called.
   */
  export let externalSort = false;

  /**
   * Set to `true` to only toggle between "ascending" and
   * "descending" sort directions, skipping "none".
   */
  export let sortAlways = false;

  /**
   * Specify a default sort comparator for all sortable columns.
   * Per-header `sort` functions take precedence over this prop.
   *
   * With a typed row generic, `a` and `b` are {@link DataTableSortValue} (the union of cell value types over every {@link DataTableKey} on `Row`). Narrow using `context.key` (typed as {@link DataTableKey}) or runtime checks.
   *
   * @example
   * ```svelte
   * <DataTable
   *   sort={(a, b, { key }) => {
   *     switch (key) {
   *       case "expireDate":
   *         return new Date(a) - new Date(b);
   *       case "port":
   *         return a - b;
   *       default:
   *         return String(a).localeCompare(String(b));
   *     }
   *   }}
   * />
   * ```
   * @type {((a: DataTableSortValue<Row>, b: DataTableSortValue<Row>, context: { key: DataTableKey<Row>; ascending: boolean; row_a: Row; row_b: Row }) => number) | undefined}
   */
  export let sort = undefined;

  /**
   * Specify the text that names the row decorator column for assistive
   * technology. Only used when the `rowDecorator` slot is used.
   */
  export let rowDecoratorDescription = "AI label";

  /**
   * Override the text announced after `sortKey` or `sortDirection` changes.
   * `header` is the sorted column. For `"none"`, it is the column that was
   * sorted before.
   * @type {(header: DataTableHeader<Row> | undefined, direction: "none" | "ascending" | "descending") => string}
   */
  export let sortStatusText = function sortStatusText(header, direction) {
    if (direction === "none" || !header) return "Not sorted";
    return `Sorted by ${headerText(header)}, ${direction}`;
  };

  /**
   * Set to `true` for the expandable variant.
   * Automatically set to `true` if `batchExpansion` is `true`.
   * @bindable writable
   */
  export let expandable = false;

  /**
   * Set to `true` to enable batch expansion.
   */
  export let batchExpansion = false;

  /**
   * Specify the row ids to be expanded.
   * @type {ReadonlyArray<Row["id"]>}
   * @bindable writable
   */
  export let expandedRowIds = [];

  /**
   * Specify the ids for rows that should not be expandable.
   * @type {ReadonlyArray<Row["id"]>}
   */
  export let nonExpandableRowIds = [];

  /**
   * Set to `true` for the radio selection variant.
   * Row selection is enabled regardless of `selectable`.
   */
  export let radio = false;

  /**
   * Set to `true` so clicking an already-selected `radio` row clears the
   * selection instead of leaving it selected. Only applies with `radio`.
   */
  export let allowDeselect = false;

  /**
   * Set to `true` for the selectable variant.
   * Shift-clicking a row checkbox extends selection to every row between it and the last row clicked (not supported with `radio`).
   * @bindable writable
   */
  export let selectable = false;

  /**
   * Set to `true` to enable batch selection.
   * Row selection is enabled regardless of `selectable`.
   */
  export let batchSelection = false;

  /**
   * Specify the row ids to be selected.
   * @type {ReadonlyArray<Row["id"]>}
   * @bindable writable
   */
  export let selectedRowIds = [];

  /**
   * Specify the ids of rows that should not be selectable.
   * @type {ReadonlyArray<Row["id"]>}
   */
  export let nonSelectableRowIds = [];

  /**
   * Specify the row ids to highlight.
   * Adds `bx--data-table--highlighted-row`. The highlighted row class is themed by default.
   * @type {ReadonlyArray<Row["id"]>}
   * @bindable writable
   */
  export let highlightedRowIds = [];

  /**
   * Set to `true` to let the reader put the rows in another order. Each row
   * gets a handle to drag, and a press on it opens a menu with the same
   * moves. A selected row takes the rest of the selection along, and with
   * `groupBy` a row stays in its group. Needs a `row:move` handler. While the
   * table is sorted, the menu offers to clear the sort instead.
   */
  export let reorderable = false;

  /**
   * The values that the reader changed and the page hasn't saved, by row id
   * and column key. The table shows them, but sorts and filters by the saved
   * ones and never writes to `rows`. Save them, then set this to `{}`.
   * @type {Record<string, Record<string, DataTableValue>>}
   * @bindable writable
   */
  export let changes = {};

  /**
   * The id of the row whose `editable` columns show fields.
   * @type {null | Row["id"]}
   * @bindable writable
   */
  export let editingRowId = null;

  /**
   * Check a row with its changes. Return a message for each column that has
   * a problem, by its key. Runs when the reader leaves the row. Return
   * `{ warn: "…" }` for something they should know that isn't a problem.
   * @type {((row: Row) => Record<string, string | { warn: string | undefined | null | false } | undefined | null | false>) | undefined}
   */
  export let validateRow = undefined;

  /**
   * Specify the ids of rows that can't be edited
   * @type {ReadonlyArray<Row["id"]>}
   */
  export let nonEditableRowIds = [];

  /**
   * The ids of all rows after sorting and filtering, in order and on every
   * page. Use it to find the next or previous row. The rows of a collapsed
   * group are left out. Derived from the table; writes to this prop are
   * overwritten.
   * @type {ReadonlyArray<Row["id"]>}
   * @bindable readonly
   */
  export let displayedRowIds = [];

  /**
   * Set to `true` to keep the header in view in a scroll box around the
   * table, or to `"page"` to stick it to the page, below the UI Shell
   * `Header` and any sticky bar above the table. A table wider than its
   * container needs a browser with single-axis scroll containers for
   * `"page"`; in others its header scrolls away. `"page"` has no effect with
   * `virtualize`, which scrolls the rows in a box.
   * @type {boolean | "page"}
   */
  export let stickyHeader = false;

  /**
   * Override the maximum height of the sticky header table, replacing the
   * default `300px`. Only applies when `stickyHeader` is `true`. Pass a number
   * (interpreted as `px`) or a CSS length string (e.g. `"100%"`, `"24rem"`).
   * @type {number | string | undefined}
   */
  export let stickyHeaderMaxHeight = undefined;

  /** Set to `true` to use static width */
  export let useStaticWidth = false;

  /**
   * Set to `true` to use a fixed table layout, where a header's `width`/`minWidth`
   * is the column's exact rendered size instead of a floor that content can grow past.
   * Unset columns share the remaining space equally.
   */
  export let fixedLayout = false;

  /**
   * Filter rows by column. A row shows when it matches every filter, and the
   * `ToolbarSearch` value if there is one. The list is plain data, so it can
   * be saved, sent to a server or put in a URL.
   * @type {ReadonlyArray<DataTableFilter>}
   * @bindable writable
   */
  export let filters = [];

  /**
   * Set to `true` when `rows` already match `filters`, for example from a
   * server. The table still shows and changes the filters and dispatches
   * `filter`, but leaves the rows as given. `header.matches` is not called.
   */
  export let externalFilter = false;

  /**
   * Set to `true` to add a handle to each column header that makes the column
   * wider or narrower. A header's `columnResizable` overrides it.
   */
  export let resizable = false;

  /**
   * The widths in pixels by `header.key`, once the reader has changed one.
   * The table is then as wide as its columns. Bind it to save the widths,
   * and set it to `{}` for the columns' own widths again.
   * @type {Record<string, number>}
   */
  export let columnWidths = {};

  /**
   * Set the filtering strategy used by `ToolbarSearch` and `filters`.
   * - `"remove"`: remove non-matching rows from the DOM and recreate them when the
   *   filter clears.
   * - `"hide"`: keep all rows mounted and hide non-matching rows with the `hidden`
   *   attribute, preserving focus, inputs, and open menus.
   *
   * `"hide"` falls back to `"remove"` with `pageSize`, `virtualize` or `groupBy`.
   *
   * Because `"hide"` keeps every row mounted, each keystroke re-renders all
   * rows, not just matching ones. For large row counts (hundreds or more),
   * prefer `"remove"`, pagination, or virtualization.
   * @type {"remove" | "hide"}
   */
  export let filterMode = "remove";

  /**
   * Specify the number of items to display in a page. This slices `rows`
   * client side. For server pagination, pass only the current page as `rows`
   * and bind `page` and `pageSize` on `Pagination` instead.
   */
  export let pageSize = 0;

  /**
   * Set to `number` to set current page. Past the last page, the table shows
   * the last page that has rows.
   */
  export let page = 0;

  /**
   * Enable virtualization for large row lists. Virtualization renders only the rows currently visible in the viewport, improving performance for large datasets.
   *
   * Virtualization is opt-in. Set `virtualize={true}` to enable with default settings, or pass a configuration object to customize.
   * Virtualized tables are intended for use with `stickyHeader={true}` so the header stays visible while scrolling. Pagination is ignored when virtualization is enabled.
   * Virtualization assumes a uniform row height; combining it with `expandable` rows is not supported and may cause incorrect scroll-spacer sizing when rows are expanded mid-list.
   *
   * Provide an object to customize virtualization behavior:
   * - `itemHeight` (default: 48 for medium size, adjusted for size variant): The height in pixels of each row. Specify a custom value when using custom slots with multi-line content or different heights.
   * - `maxVisibleRows` (default: 10): The maximum number of rows to display in the viewport. The container height will be calculated as `itemHeight * maxVisibleRows`. Overridden by `containerHeight` if explicitly provided.
   * - `containerHeight` (default: calculated from maxVisibleRows): The maximum height in pixels of the table body container. If not provided and `stickyHeader` is `true` with a numeric `stickyHeaderMaxHeight`, that value is used instead so the virtual window matches the visible scroll area; otherwise calculated from `itemHeight * maxVisibleRows`. A string `stickyHeaderMaxHeight` (e.g. `"50vh"`) does not feed virtualization.
   * - `overscan` (default: 3): The number of extra rows to render above and below the viewport for smoother scrolling. Higher values may cause more flickering during very fast scrolling.
   * - `threshold` (default: 100): The minimum number of rows required before virtualization activates. Tables with fewer rows will render all rows normally without virtualization.
   * - `maxItems` (default: undefined): The maximum number of rows to render. When undefined, all visible rows are rendered.
   * @type {undefined | boolean | { itemHeight?: number, maxVisibleRows?: number, containerHeight?: number, overscan?: number, threshold?: number, maxItems?: number }}
   */
  export let virtualize = undefined;

  /**
   * Obtain a reference to the table wrapper element. When virtualization is enabled and `stickyHeader` is false, this element is the scroll container—use `bind:scrollContainerRef` to programmatically control scroll position (e.g. `scrollContainerRef.scrollTop = 0`).
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let scrollContainerRef = null;

  /**
   * Override the default table header translation ids. Unset, a header uses
   * `setTranslateContext`, then English.
   * @type {((id: import("./TableHeader.svelte").TableHeaderTranslationId) => string) | undefined}
   */
  export let tableHeaderTranslateWithId = undefined;

  /**
   * Override the default translation ids for the expand, select and reorder
   * controls. A text about a row gets its name, position and the like in
   * `params`. Unset, it uses `setTranslateContext`, then English.
   * @type {(id: DataTableTranslationId, params?: DataTableTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params = {}) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) => {
        const value =
          params[/** @type {keyof DataTableTranslationParams} */ (key)];
        return typeof value === "number"
          ? value.toLocaleString("en-US")
          : (value ?? "");
      })
    );
  };

  /**
   * Default translation ids.
   * @type {{ expandAll: "expandAll"; collapseAll: "collapseAll"; expandRow: "expandRow"; collapseRow: "collapseRow"; expandColumn: "expandColumn"; selectAll: "selectAll"; selectRow: "selectRow"; expandAllGroups: "expandAllGroups"; collapseAllGroups: "collapseAllGroups"; noGroup: "noGroup"; reorderColumn: "reorderColumn"; reorderRow: "reorderRow"; reorderRows: "reorderRows"; reorderClearSort: "reorderClearSort"; moveHeading: "moveHeading"; moveUp: "moveUp"; moveDown: "moveDown"; moveToTop: "moveToTop"; moveToBottom: "moveToBottom"; moveToPosition: "moveToPosition"; movePosition: "movePosition"; movePositionHint: "movePositionHint"; movePositionInvalid: "movePositionInvalid"; moveSubmit: "moveSubmit"; moveCancelButton: "moveCancelButton"; moveCanceled: "moveCanceled"; rowMoved: "rowMoved"; editColumn: "editColumn"; editRow: "editRow"; keepRowEdit: "keepRowEdit"; cancelRowEdit: "cancelRowEdit"; undoRowEdit: "undoRowEdit"; cellWas: "cellWas"; cellWasEmpty: "cellWasEmpty" }}
   */
  export const translationIds = {
    expandAll: "expandAll",
    collapseAll: "collapseAll",
    expandRow: "expandRow",
    collapseRow: "collapseRow",
    expandColumn: "expandColumn",
    selectAll: "selectAll",
    selectRow: "selectRow",
    expandAllGroups: "expandAllGroups",
    collapseAllGroups: "collapseAllGroups",
    noGroup: "noGroup",
    reorderColumn: "reorderColumn",
    reorderRow: "reorderRow",
    reorderRows: "reorderRows",
    reorderClearSort: "reorderClearSort",
    moveHeading: "moveHeading",
    moveUp: "moveUp",
    moveDown: "moveDown",
    moveToTop: "moveToTop",
    moveToBottom: "moveToBottom",
    moveToPosition: "moveToPosition",
    movePosition: "movePosition",
    movePositionHint: "movePositionHint",
    movePositionInvalid: "movePositionInvalid",
    moveSubmit: "moveSubmit",
    moveCancelButton: "moveCancelButton",
    moveCanceled: "moveCanceled",
    rowMoved: "rowMoved",
    editColumn: "editColumn",
    editRow: "editRow",
    keepRowEdit: "keepRowEdit",
    cancelRowEdit: "cancelRowEdit",
    undoRowEdit: "undoRowEdit",
    cellWas: "cellWas",
    cellWasEmpty: "cellWasEmpty",
  };

  const translate = getTranslateContext();

  const defaultTranslations = {
    [translationIds.expandAll]: "Expand all rows",
    [translationIds.collapseAll]: "Collapse all rows",
    [translationIds.expandRow]: "Expand current row",
    [translationIds.collapseRow]: "Collapse current row",
    [translationIds.expandColumn]: "Expand rows",
    [translationIds.selectAll]: "Select all rows",
    [translationIds.selectRow]: "Select row",
    [translationIds.expandAllGroups]: "Expand all groups",
    [translationIds.collapseAllGroups]: "Collapse all groups",
    [translationIds.noGroup]: "No group",
    [translationIds.reorderColumn]: "Order",
    [translationIds.reorderRow]: "Move {name}",
    [translationIds.reorderRows]: "{count} rows",
    [translationIds.reorderClearSort]: "Clear the sort to move rows",
    [translationIds.moveHeading]: "Move {name}",
    [translationIds.moveUp]: "Move up",
    [translationIds.moveDown]: "Move down",
    [translationIds.moveToTop]: "Move to the top",
    [translationIds.moveToBottom]: "Move to the bottom",
    [translationIds.moveToPosition]: "Move to position",
    [translationIds.movePosition]: "Position",
    [translationIds.movePositionHint]: "1 to {total}. Now {position}.",
    [translationIds.movePositionInvalid]: "Enter a number from 1 to {total}",
    [translationIds.moveSubmit]: "Move",
    [translationIds.moveCancelButton]: "Cancel",
    [translationIds.moveCanceled]: "Nothing moved",
    [translationIds.rowMoved]: "{name} moved to position {position} of {total}",
    [translationIds.editColumn]: "Edit",
    [translationIds.editRow]: "Edit {name}",
    [translationIds.keepRowEdit]: "Keep changes to {name}",
    [translationIds.cancelRowEdit]: "Cancel changes to {name}",
    [translationIds.undoRowEdit]: "Undo changes to {name}",
    [translationIds.cellWas]: "Changed, was {value}",
    [translationIds.cellWasEmpty]: "Changed, was empty",
  };

  import {
    createEventDispatcher,
    getContext,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { writable } from "svelte/store";
  import Decorator from "../AILabel/Decorator.svelte";
  import { sameIds } from "../ActionBar/action-bar-fit.js";
  import InlineCheckbox from "../Checkbox/InlineCheckbox.svelte";
  import { createStatusAnnouncer } from "../ListBox/menu-status.js";
  import { LOADING_ANNOUNCE_DELAY_MS } from "../constants/timing.js";
  import BuiltinChevronRight from "../icons/ChevronRight.svelte";
  import BuiltinDraggable from "../icons/Draggable.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { toCssLength } from "../utils/css-length.js";
  import { createLoadingDelay } from "../utils/delayed-loading.js";
  import { focusHandoff } from "../utils/focus-handoff.js";
  import { formReset } from "../utils/form-reset.js";
  import { forwardShiftClick } from "../utils/forward-shift-click.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { idToken } from "../utils/id-token.js";
  import { createScrollEndTracker } from "../utils/is-scroll-near-end.js";
  import { localeDirection } from "../utils/locale-direction.js";
  import { noop } from "../utils/noop.js";
  import { rangeSlice } from "../utils/range-slice.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { normalizeDataTableSize } from "../utils/size-aliases.js";
  import { resolveSizeToken } from "../utils/size-token.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import {
    DEFAULT_VIRTUAL_LIST_CONFIG,
    virtualize as virtualizeUtil,
  } from "../utils/virtualize.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import DataTableDigits from "./DataTableDigits.svelte";
  import DataTableDroppedCells from "./DataTableDroppedCells.svelte";
  import DataTableEditButtons from "./DataTableEditButtons.svelte";
  import DataTableEditCells from "./DataTableEditCells.svelte";
  import DataTableGroupRow from "./DataTableGroupRow.svelte";
  import DataTableRowCells from "./DataTableRowCells.svelte";
  import DataTableRowMessage from "./DataTableRowMessage.svelte";
  import Table from "./Table.svelte";
  import TableContainer from "./TableContainer.svelte";
  import TableFoot from "./TableFoot.svelte";
  import TableHead from "./TableHead.svelte";
  import TableHeader from "./TableHeader.svelte";
  import TableRow from "./TableRow.svelte";
  import {
    FILTER_OPS,
    isFilterActive,
    matchesFilters,
  } from "./column-filters.js";
  import { fitColumns, measureColumns } from "./column-fit.js";
  import { columnBounds, columnWidth } from "./column-widths.js";
  import {
    clampPage,
    compareValues,
    flattenGroups,
    formatHeaderWidth,
    getDisplayedRows,
    groupHeaders,
    groupNameOf,
    groupRows,
    headerText,
    resolvePath,
    RowGroup,
    shouldIgnoreRowClick,
    summarizeColumn,
  } from "./data-table-utils.js";
  import {
    lazyDataTableEdit,
    lazyDataTableEditField,
  } from "./lazy-data-table-edit.js";
  import { lazyDataTableReorder } from "./lazy-data-table-reorder.js";
  import { lazyDataTableResize } from "./lazy-data-table-resize.js";
  import {
    displayColumnValue,
    formatNumberValue,
    hasUnevenDigits,
  } from "./number-column.js";
  import {
    heldPins,
    observePins,
    orderByPin,
    pinColumns,
    pinnedOffsets,
    pinOfHeading,
  } from "./pinned-columns.js";
  import { createPrintView } from "./print-view.js";
  import { messagesOf, withChanges } from "./row-edit.js";

  const { ChevronRight = BuiltinChevronRight, Draggable = BuiltinDraggable } =
    getIconContext();

  const dispatch = createEventDispatcher();
  /**
   * @type {import("svelte/store").Writable<ReadonlyArray<Row["id"]>>}
   */
  const batchSelectedIds = writable([]);
  // `ToolbarSearch` searches again when the columns it looks in change.
  const searchedColumns = writable("");
  /**
   * @type {import("svelte/store").Writable<ReadonlyArray<Row>>}
   */
  const tableRows = writable(rows);
  /**
   * The table's sort, for the menu of a column header.
   * @type {import("svelte/store").Writable<{ sortKey: DataTableKey<Row> | null; sortDirection: "none" | "ascending" | "descending"; sortable: boolean; sortAlways: boolean; isSortable: (header: DataTableHeader<Row>) => boolean }>}
   */
  const tableSort = writable({
    sortKey,
    sortDirection,
    sortable,
    sortAlways,
    isSortable: isHeaderSortable,
  });
  /**
   * The ids that match the search and the filters, once either applied.
   * @type {import("svelte/store").Writable<ReadonlyArray<Row["id"]> | undefined>}
   */
  const matchedRowIds = writable(undefined);
  /**
   * The filters and the number of rows they leave, for `TableFilters` and
   * `TableColumnFilter`. `rows` has every row.
   * @type {import("svelte/store").Writable<{ filters: ReadonlyArray<DataTableFilter>; headers: ReadonlyArray<DataTableHeader<Row>>; rows: ReadonlyArray<Row>; shown: number; locale?: string }>}
   */
  const tableFilters = writable({ filters, headers, rows, shown: 0 });

  /** @param {ReadonlyArray<DataTableFilter>} next */
  function setFilters(next) {
    if (dispatch("filter", { filters: next }, { cancelable: true })) {
      filters = next;
    }
  }
  /**
   * Exposes the table size to slotted content (e.g. `Toolbar`)
   * so it can derive a matching size unless explicitly overridden.
   * @type {import("svelte/store").Writable<"compact" | "short" | "medium" | "tall" | undefined>}
   */
  const tableSize = writable(normalizeDataTableSize(size));
  $: effectiveSize = normalizeDataTableSize(size);
  $: $tableSize = effectiveSize;

  /**
   * The size token and default height of a row per size variant, matching
   * `bx--data-table--<size>`
   * @type {Record<string, { token: "xsmall" | "small" | "medium" | "large" | "xlarge", height: number }>}
   */
  const ROW_SIZES = {
    compact: { token: "xsmall", height: 24 },
    short: { token: "small", height: 32 },
    medium: { token: "medium", height: 40 },
    tall: { token: "xlarge", height: 64 },
  };

  /** Row height when `size` is unset */
  const DEFAULT_ROW_SIZE = {
    token: /** @type {const} */ ("large"),
    height: 48,
  };

  /** @type {{ "aria-hidden": "true" | "false"; class: string; }} */
  const expandIconProps = {
    "aria-hidden": "true",
    class: "bx--table-expand__svg",
  };

  let tableBodyScrollTop = 0;
  let prevExpandedRowIds = [];
  /** @type {null | HTMLElement} */
  let tableRef = null;

  /** The table has the styles of its theme only once it is in the page. */
  let isMounted = false;
  /** @type {null | (() => void)} */
  let scrollListenerCleanup = null;

  const scrollEndTracker = createScrollEndTracker();

  /**
   * Shared by the sticky-header `<section>` listener and the non-sticky
   * container's `on:scroll`, so `scrollend` rides the existing scroll
   * tracking instead of adding a second listener on the same element.
   * @param {Event} event
   */
  function handleScroll(event) {
    const target = /** @type {HTMLElement} */ (event.currentTarget);
    tableBodyScrollTop = target.scrollTop || 0;
    const detail = scrollEndTracker.observe({
      scrollTop: tableBodyScrollTop,
      scrollHeight: target.scrollHeight,
      clientHeight: target.clientHeight,
      itemCount: rowsToVirtualize.length,
    });
    if (detail) dispatch("scrollend", detail);
  }

  // Clean up scroll listener when virtualization or sticky header is disabled
  $: if ((!virtualConfig || !boxHeader) && scrollListenerCleanup) {
    scrollListenerCleanup();
    scrollListenerCleanup = null;
  }

  $: if (virtualConfig && boxHeader && tableRef && calculatedContainerHeight) {
    if (scrollListenerCleanup) {
      scrollListenerCleanup();
      scrollListenerCleanup = null;
    }
    // With `stickyHeader`, `Table` binds its scrolling `<section>` as `ref`.
    const container = tableRef;
    container.addEventListener("scroll", handleScroll, { passive: true });
    scrollListenerCleanup = () => {
      container.removeEventListener("scroll", handleScroll);
    };
  }

  onMount(() => {
    isMounted = true;
    return () => {
      if (scrollListenerCleanup) scrollListenerCleanup();
      updateLoadingIsSlow.cancel();
      clearTimeout(loadingTextTimer);
    };
  });

  // `id` prefixes the ids of radio buttons, checkboxes, etc.
  // since there may be multiple `DataTable` instances that have overlapping row ids.
  $: selectionName = inputName ?? id;

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 4)
  }`;

  // Label the table with its title/description. Only when the default
  // heading markup renders (not overridden via the titleChildren /
  // descriptionChildren slots, whose custom markup we don't control ids for).
  $: titleId = `${id}-title`;
  $: descriptionId = `${id}-description`;
  $: hasTitle = !!title && !$$slots.titleChildren;
  $: hasDescription = !!description && !$$slots.descriptionChildren;

  // `headers` is compared by identity, so a consumer that rebuilds a
  // new-but-equal array (or reassigns from an object reassigned to an equal
  // one) would otherwise re-sort and re-render every cell for an identical
  // result. Alias to a stable reference that only moves when the header set
  // actually differs, and derive every reader below from it. Functions
  // (`sort`, `display`) are compared by identity: a consumer that rebuilds
  // `headers` with inline arrow functions still re-runs, as it must.
  //
  // Compared against shallow copies, not `headers` itself: an in-place edit
  // (`headers[i].columnHidden = true; headers = headers`) keeps the same
  // array reference, so `deepEqual(stableHeaders, headers)` would take the
  // reference fast path and report "unchanged" even though the content
  // moved. A snapshot of independent copies forces the real comparison.
  let stableHeaders = headers;
  let headersSnapshot = headers.map((header) => ({ ...header }));

  /** @param {ReadonlyArray<DataTableHeader<Row>>} nextHeaders */
  function headersUnchanged(nextHeaders) {
    return deepEqual(headersSnapshot, nextHeaders);
  }

  $: if (!headersUnchanged(headers)) {
    stableHeaders = headers;
    headersSnapshot = headers.map((header) => ({ ...header }));
  }

  // A columnHidden header stays in `headers`, the column definition, and is
  // skipped everywhere the rendered column set is meant.
  $: shownHeaders = stableHeaders.filter((header) => !header.columnHidden);
  $: hasEditing =
    !virtualize &&
    shownHeaders.some((header) => !header.empty && header.editable);
  $: columnHeaders = hasEditing
    ? [...shownHeaders, editHeader(shownHeaders, translateWithId)]
    : shownHeaders;

  /**
   * The column with the Edit buttons. It stays in view next to other columns
   * that do.
   * @param {ReadonlyArray<DataTableHeader<Row>>} headers
   * @param {typeof translateWithId} text
   * @returns {DataTableEmptyHeader<Row>}
   */
  function editHeader(headers, text) {
    return {
      key: EDIT,
      empty: true,
      value: text("editColumn"),
      columnPinned: headers.some(({ columnPinned }) => columnPinned === "end")
        ? "end"
        : undefined,
    };
  }

  /**
   * Keys of the columns with a `priority` that have no room.
   * @type {ReadonlySet<string>}
   */
  let droppedKeys = new Set();
  $: visibleHeaders = orderByPin(
    droppedKeys.size === 0
      ? columnHeaders
      : columnHeaders.filter((header) => !droppedKeys.has(header.key)),
  );
  $: droppedHeaders = columnHeaders.filter((header) =>
    droppedKeys.has(header.key),
  );
  $: headerRuns = groupHeaders(visibleHeaders);
  $: hasHeaderGroups = headerRuns.some((run) => run.group !== undefined);
  $: headerRowSpan = hasHeaderGroups ? 2 : undefined;
  $: cellHeaderIds = buildCellHeaderIds(headerRuns, id);

  /** @typedef {{ key: string; startsGroup: boolean; header?: any; group?: { id: string; text: string; headers: ReadonlyArray<any> } }} HeaderCell */

  /**
   * @param {ReadonlyArray<DataTableHeader<Row>>} headers
   * @param {string} tableId
   */
  function headerGroupId(headers, tableId) {
    return `${tableId}-group-${idToken(headers[0].key)}`;
  }

  /**
   * The cells of each header row. A header outside a group spans both rows,
   * so it is in the top one.
   * @param {ReturnType<typeof groupHeaders<DataTableHeader<Row>>>} runs
   * @param {boolean} grouped
   * @param {boolean} hasLeadingColumns
   * @param {string} tableId
   * @returns {Array<{ id: "top" | "bottom"; rowSpan: number | undefined; cells: HeaderCell[] }>}
   */
  function buildHeaderRows(runs, grouped, hasLeadingColumns, tableId) {
    /** @type {HeaderCell[]} */
    const top = [];
    /** @type {HeaderCell[]} */
    const bottom = [];
    for (const [index, { group, headers }] of runs.entries()) {
      // A line sets a group apart from the columns on both sides, except at
      // the table's edge.
      const startsGroup =
        index > 0 || (hasLeadingColumns && group !== undefined);
      const cells = headers.map((header, position) => ({
        key: header.key,
        header,
        startsGroup: startsGroup && position === 0,
      }));
      if (group === undefined) {
        top.push(...cells);
      } else {
        const groupId = headerGroupId(headers, tableId);
        top.push({
          key: groupId,
          startsGroup,
          group: { id: groupId, text: group, headers },
        });
        bottom.push(...cells);
      }
    }
    if (!grouped) return [{ id: "top", rowSpan: undefined, cells: top }];
    return [
      { id: "top", rowSpan: 2, cells: top },
      { id: "bottom", rowSpan: undefined, cells: bottom },
    ];
  }

  /**
   * The `headers` attribute of each column's cells: its group, then itself.
   * @param {ReturnType<typeof groupHeaders<DataTableHeader<Row>>>} runs
   * @param {string} tableId
   */
  function buildCellHeaderIds(runs, tableId) {
    /** @type {Record<string, string>} */
    const ids = {};
    for (const { group, headers } of runs) {
      for (const { key } of headers) {
        const columnId = `${tableId}-${idToken(key)}`;
        ids[key] =
          group === undefined
            ? columnId
            : `${headerGroupId(headers, tableId)} ${columnId}`;
      }
    }
    return ids;
  }

  // A single stable reference that only moves when `rows` genuinely differs
  // by value, shared by the filter-replay block and the cell cache block
  // below. Sharing one signal matters: if each block tracked its own "last
  // seen `rows`" by identity, a new-but-equal array would still look changed
  // to whichever block wasn't updated, defeating the guard.
  let stableRows = rows;
  // The `rows` array `stableRows` holds, or was copied from.
  let rowsSource = rows;

  /** @param {ReadonlyArray<Row>} next */
  function syncStableRows(next) {
    if (next === rowsSource) {
      // The array was mutated in place (`rows.splice(...); rows = rows`, or
      // a Svelte 5 `$state` array edited without reassignment).
      // `originalRows` is a copy of its old contents. If it holds the same
      // rows in the same order, only a row's fields changed, which waits
      // for `refreshRow`. Otherwise copy it: the blocks below compare
      // `stableRows` by reference, and `rowById` must hold every row id the
      // row blocks render.
      if (!sameArrayItems(originalRows, next)) stableRows = [...next];
      return;
    }
    rowsSource = next;
    if (!rowsUnchanged(stableRows, next)) stableRows = next;
  }

  $: syncStableRows(rows);

  // Hidden columns are excluded: matching on a column the user cannot see
  // produces results they cannot explain. A column without room stays in, or
  // the results would change with the table's width.
  $: searchableKeys = columnHeaders
    .filter((header) => !header.empty && header.key)
    .map((header) => header.key);
  // Text, so that new `headers` with the same columns don't search again.
  $: searchedColumns.set(searchableKeys.join());

  // Store a copy of the original rows for filter restoration.
  let prevFilterRows = stableRows;
  let originalRows = [...stableRows];
  // Row ids that match the active filter. In "hide" mode this toggles `hidden` on rows
  // instead of shrinking `tableRows`.
  let matchedRowIdsSet = new Set(originalRows.map((row) => row.id));
  // Last filter applied via `filterRows`, replayed when `rows` changes so
  // an active search is not silently dropped on row reassignment.
  let prevSearchValue = "";
  /** @type {undefined | ((row: Row, value: string) => boolean)} */
  let prevCustomFilter;
  /**
   * The filters last applied, without the ones that match everything.
   * @type {ReadonlyArray<DataTableFilter>}
   */
  let activeFilters = [];

  /**
   * @type {(searchValue: number | string, customFilter?: (row: Row, value: string) => boolean) => ReadonlyArray<Row["id"]>}
   */
  function filterRows(searchValue, customFilter) {
    // ToolbarSearch accepts numbers as well as strings. Keep the replayed
    // search as text so later row or filter-mode changes use the same query.
    prevSearchValue = String(searchValue ?? "");
    prevCustomFilter = customFilter;
    return applyFilters();
  }

  /**
   * Find the rows that match the search and every column filter.
   * @returns {ReadonlyArray<Row["id"]>}
   */
  function applyFilters() {
    const value = prevSearchValue.trim().toLowerCase();
    const customFilter = prevCustomFilter;
    let filteredRows = originalRows;

    if (value.length > 0 && typeof customFilter === "function") {
      // Apply custom filter if provided.
      filteredRows = filteredRows.filter((row) => customFilter(row, value));
    } else if (value.length > 0) {
      // Default filter checks fields defined in headers
      // for a basic, case-insensitive match (non-fuzzy).
      // This supports nested keys like "contact.company".
      filteredRows = filteredRows.filter((row) => {
        return searchableKeys.some((searchKey) => {
          const cellValue = resolvePath(row, searchKey);
          if (typeof cellValue === "string" || typeof cellValue === "number") {
            return `${cellValue}`?.toLowerCase().includes(value);
          }
          return false;
        });
      });
    }

    if (activeFilters.length > 0) {
      filteredRows = filteredRows.filter((row) =>
        matchesFilters(row, activeFilters, headers),
      );
    }

    const ids = filteredRows.map((row) => row.id);
    matchedRowIdsSet = new Set(ids);
    // "hide" mode keeps every row mounted and drives visibility via `matchedRowIdsSet`;
    // otherwise shrink the rendered set as before.
    tableRows.set(hideMode ? originalRows : filteredRows);
    matchedRowIds.set(ids);
    return ids;
  }

  const isFiltering = () =>
    activeFilters.length > 0 || prevSearchValue.trim() !== "";

  /** @type {Set<string>} */
  const warnedOps = new Set();

  /**
   * Compares by value: an inline list is a new one on every update, and a
   * list can be changed in place.
   * @param {ReadonlyArray<DataTableFilter>} next
   * @param {boolean} external
   */
  function syncFilters(next, external) {
    for (const { key, op } of next) {
      if (FILTER_OPS.includes(op) || warnedOps.has(op)) continue;
      warnedOps.add(op);
      console.warn(
        `[DataTable.svelte] left out the filter on "${key}" with the unknown op "${op}". Value must be one of: ${JSON.stringify(FILTER_OPS)}`,
      );
    }
    const active = external ? [] : next.filter(isFilterActive);
    if (deepEqual(active, activeFilters)) return;
    activeFilters = active.map((filter) => ({
      ...filter,
      values: [...filter.values],
    }));
    applyFilters();
  }

  $: syncFilters(filters, externalFilter);

  $: if (stableRows !== prevFilterRows) {
    originalRows = [...stableRows];
    prevFilterRows = stableRows;
    if (isFiltering()) {
      applyFilters();
    } else {
      matchedRowIdsSet = new Set(stableRows.map((row) => row.id));
      $tableRows = stableRows;
    }
  }

  // Replay the active filter when the strategy flips so the rendered set and the
  // matched ids stay consistent (for example switching to "remove" must re-shrink
  // `tableRows`, and switching to "hide" must restore the full mounted set).
  // `hideMode` is declared by the `$:` below, and unset until it runs.
  /** @type {boolean | undefined} */
  let prevHideMode;
  $: if (hideMode !== prevHideMode) {
    prevHideMode = hideMode;
    if (isFiltering()) applyFilters();
  }

  /**
   * @type {() => void}
   */
  function resetSelectedRowIds() {
    selectedRowIds = [];
    rangeAnchorRowId = null;
  }

  /**
   * A form reset unchecks the row inputs without a change event. Read the
   * rows still checked (none, unless the markup was server-rendered with
   * `checked`) back into `selectedRowIds`, mapping each input's string value
   * to its row id. Inputs of a nested data table are skipped. Fires no
   * events.
   * @type {() => void}
   */
  function handleFormReset() {
    if (!isSelectionEnabled || !scrollContainerRef) return;
    const table = scrollContainerRef.querySelector("table");
    const rowIdByValue = new Map(
      $tableRows.map((row) => [String(row.id), row.id]),
    );
    const next = [];
    for (const input of scrollContainerRef.querySelectorAll("input")) {
      if (
        input.name !== selectionName ||
        !input.checked ||
        input.closest("table") !== table ||
        !rowIdByValue.has(input.value)
      ) {
        continue;
      }
      next.push(rowIdByValue.get(input.value));
    }
    selectedRowIds = next;
    rangeAnchorRowId = null;
  }

  /** Anchor row id for shift+click range selection; cleared when the anchor no longer exists in the current row order. */
  /** @type {null | Row["id"]} */
  let rangeAnchorRowId = null;

  /**
   * Apply `checked` to every selectable row between the anchor row and `targetIndex` (inclusive),
   * where `targetIndex` is a position in `rowsToVirtualize`. Returns `false` if the anchor row
   * is no longer present (for example, filtered out), so the caller can fall back to a single toggle.
   * @type {(targetIndex: number, checked: boolean) => boolean}
   */
  function selectRowRange(targetIndex, checked) {
    const anchorIndex = rowsToVirtualize.findIndex(
      (row) => row.id === rangeAnchorRowId,
    );
    const rows = rangeSlice(
      rowsToVirtualize,
      anchorIndex,
      targetIndex,
      (row) =>
        !(row instanceof RowGroup) &&
        !nonSelectableRowIdsSet.has(row.id) &&
        // "hide" mode keeps filtered-out rows mounted (and in `rowsToVirtualize`).
        (!hideMode || matchedRowIdsSet.has(row.id)),
    );
    if (rows === null) return false;

    const next = new Set(selectedRowIds);
    for (const row of rows) {
      if (checked) {
        next.add(row.id);
      } else {
        next.delete(row.id);
      }
    }
    selectedRowIds = [...next];
    return true;
  }

  /**
   * With `allowDeselect`, clicking an already-selected radio row clears the
   * selection. This listens for `click` rather than `change`: clicking a
   * radio's associated `<label>` re-dispatches the click onto the hidden
   * input, whose native activation behavior re-checks it and fires `change`
   * right after this handler clears the selection. `preventDefault` stops
   * that native activation (and the label's re-dispatch) so the clear
   * sticks.
   * @type {(row: Row, event: MouseEvent) => void}
   */
  function handleRadioColumnClick(row, event) {
    if (selectionLocked) return;
    if (!radio || !allowDeselect || !selectedRowIdsSet.has(row.id)) return;

    event.preventDefault();
    selectedRowIds = [];
    dispatch("click:row--select", { row, selected: false });
  }

  /**
   * Header ids whose `headerDecorator` holds an active `AILabel`. The cells in
   * those columns take the AI gradient, as in Carbon v11.
   * @type {import("svelte/store").Writable<Set<string>>}
   */
  const aiLabelColumns = writable(new Set());

  /**
   * @param {string} headerId
   * @param {boolean} active
   */
  function setColumnAILabel(headerId, active) {
    aiLabelColumns.update((columns) => {
      if (active === columns.has(headerId)) return columns;
      const next = new Set(columns);
      if (active) next.add(headerId);
      else next.delete(headerId);
      return next;
    });
  }

  // Slotted children draw `{id}-slot-{name}-{n}`. A bare `{id}` prefix could
  // collide with this table's own `{id}-{header.key}` and `{id}-{row.id}`.
  createIdScope(`${id}-slot`);
  /**
   * Changes the width of one column or all, while the reader can resize them.
   * @type {import("svelte/store").Writable<{ canFit: (key: string) => boolean; fit: (key?: string) => void; reset: () => void } | null>}
   */
  const columnSizing = writable(null);
  /** Keys of the columns with a `priority` that have no room. */
  const droppedColumns = writable(droppedKeys);
  $: droppedColumns.set(droppedKeys);

  setContext("carbon:DataTable", {
    columnSizing,
    droppedColumns,
    batchSelectedIds,
    tableRows,
    matchedRowIds,
    tableFilters,
    setFilters,
    tableSize,
    resetSelectedRowIds,
    filterRows,
    searchedColumns,
    refreshRow,
    refreshCells,
    setColumnAILabel,
    tableSort,
    sortColumn,
  });

  let expanded = false;
  /** @type {null | Row["id"]} */
  let parentRowId = null;

  $: expandedRowIdsSet = new Set(expandedRowIds);

  /** @type {ReadonlyArray<Row["id"]>} */
  let prevBatchSelected = [];
  $: if (
    prevBatchSelected.length !== selectedRowIds.length ||
    selectedRowIds.some((id, i) => id !== prevBatchSelected[i])
  ) {
    prevBatchSelected = selectedRowIds;
    batchSelectedIds.set(selectedRowIds);
  }
  // In "hide" mode `tableRows` holds every row; selection, "select all", and the empty
  // state must reflect only the rows matching the active filter.
  $: matchedRows = hideMode
    ? $tableRows.filter((row) => matchedRowIdsSet.has(row.id))
    : $tableRows;
  $: rowIds = matchedRows.map((row) => row.id);
  $: tableFilters.set({
    filters,
    headers: stableHeaders,
    rows: stableRows,
    shown: matchedRows.length,
    locale,
  });

  // Use Sets for faster row lookups.
  $: selectedRowIdsSet = new Set(selectedRowIds);
  $: highlightedRowIdsSet = new Set(highlightedRowIds);
  $: nonSelectableRowIdsSet = new Set(nonSelectableRowIds);
  $: nonExpandableRowIdsSet = new Set(nonExpandableRowIds);

  $: expandableRowIds = rowIds.filter((id) => !nonExpandableRowIdsSet.has(id));
  $: selectableRowIds = rowIds.filter((id) => !nonSelectableRowIdsSet.has(id));
  // Count only the selectable rows matching the active filter: `selectedRowIds`
  // may also hold rows the filter hides (or ids no longer in `rows`), which
  // select all neither reflects nor touches.
  $: selectedSelectableCount = selectableRowIds.reduce(
    (count, id) => count + (selectedRowIdsSet.has(id) ? 1 : 0),
    0,
  );
  $: selectAll =
    selectableRowIds.length > 0 &&
    selectedSelectableCount === selectableRowIds.length;
  $: indeterminate =
    selectedSelectableCount > 0 &&
    selectedSelectableCount < selectableRowIds.length;
  $: if (batchExpansion) {
    if (!expandable) expandable = true;
    expanded =
      expandableRowIds.length > 0 &&
      expandableRowIds.every((id) => expandedRowIdsSet.has(id));
  }
  $: isSelectionEnabled = selectable || radio || batchSelection;

  /** @type {Record<string, ReturnType<typeof computeRowCells>>} */
  let tableCellsByRowId = {};
  /** @type {undefined | ReadonlyArray<Row>} */
  let prevRows;
  /** @type {undefined | ReadonlyArray<DataTableHeader<Row>>} */
  let prevVisibleHeaders;
  /** @type {undefined | ReadonlyArray<Row>} */
  let prevRowsToRender;
  let prevChanges = changes;

  /**
   * Resolve whether a header is sortable. `header.sort` overrides the
   * table-level `sortable` in either direction (`false` opts out, `true` or
   * a comparator opts in); unset inherits `sortable`.
   * @param {DataTableHeader<Row>} header
   */
  function isHeaderSortable(header) {
    if (header.sort === false) return false;
    if (header.sort === true || typeof header.sort === "function") {
      return true;
    }
    return sortable;
  }

  $: tableSort.set({
    sortKey,
    sortDirection,
    sortable,
    sortAlways,
    isSortable: isHeaderSortable,
  });

  /**
   * Build cell objects for one row. Always new objects so `display` columns re-run.
   * @param {Row} savedRow
   * @param {boolean} [dropped] - The cells of the columns without room
   */
  function computeRowCells(savedRow, dropped = false) {
    /** @type {Array<{ key: string; value: DataTableValue; display?: (item: DataTableValue, row: any) => DataTableValue; empty?: boolean; columnMenu?: boolean; columnAlign?: "start" | "end"; kind?: "number"; format?: Intl.NumberFormatOptions; editable?: "text" | "number" | true; }>} */
    const cells = [];
    const row = withChanges(savedRow, changes?.[savedRow.id]);

    // Index into every header rather than the visible ones so hiding a preceding
    // column does not renumber the generated keys the `{#each}` blocks key on.
    for (const header of dropped ? droppedHeaders : visibleHeaders) {
      cells.push({
        key: header.key ?? `key-${stableHeaders.indexOf(header)}`,
        value: header.key ? resolvePath(row, header.key) : undefined,
        display: header.display,
        empty: header.empty,
        columnMenu: header.columnMenu,
        columnAlign: header.columnAlign,
        kind: header.empty ? undefined : header.kind,
        format: header.empty ? undefined : header.format,
        editable: header.empty ? undefined : header.editable,
      });
    }

    return cells;
  }

  /**
   * @param {Row} row
   * @param {ReadonlyArray<DataTableHeader<Row>>} _droppedHeaders
   * @param {number} _refreshCount
   */
  function droppedCells(row, _droppedHeaders, _refreshCount) {
    return computeRowCells(row, true);
  }

  /**
   * Rebuild cells for a single row after an in-place edit to `rows`.
   * @type {(id: Row["id"]) => void}
   * @example
   * ```svelte
   * <DataTable bind:this={dataTable} {headers} {rows} />
   * <NumberInput min={0} bind:value={row.qty} on:input={() => dataTable.refreshRow(row.id)} />
   * ```
   */
  export function refreshRow(id) {
    const row = rows.find((row) => row.id === id);
    if (!row) return;
    refreshCount += 1;
    tableCellsByRowId = {
      ...tableCellsByRowId,
      [id]: computeRowCells(row),
    };
  }

  /** @type {HTMLElement | null} */
  let printView = null;
  /** @type {ReadonlyArray<Row> | null} */
  let loadedPrintRows = null;

  /**
   * Print the page. With a `print.rows` function, wait for its rows first.
   * The table needs `print`.
   * @type {() => Promise<void>}
   * @example
   * ```svelte
   * <DataTable bind:this={dataTable} print {headers} {rows} />
   * <Button on:click={() => dataTable.printRows()}>Print</Button>
   * ```
   */
  export async function printRows() {
    const load = typeof print === "object" ? print.rows : undefined;
    loadedPrintRows = load ? await load() : null;
    window.print();
  }

  function showPrintView() {
    const container = scrollContainerRef?.closest(".bx--data-table-container");
    if (!print || printView || !container) return;

    const options = print === true ? {} : print;
    const given = loadedPrintRows ?? options.rows?.();
    if (given instanceof Promise) given.catch(noop);
    const columns = columnHeaders.filter((header) => !header.empty);
    // The last one: an expanded row can hold a table with its own footer.
    const footerCells = $$slots.footerCell
      ? [...container.querySelectorAll("tfoot td")].slice(
          -visibleHeaders.length,
        )
      : null;

    const printedRows = Array.isArray(given)
      ? given
      : hideMode
        ? sortedRows.filter((row) => matchedRowIdsSet.has(row.id))
        : sortedRows;
    // Collapsed groups print their rows too.
    const items =
      groupBy === undefined
        ? printedRows
        : flattenGroups(
            printedRows === sortedRows
              ? groups
              : groupRows(printedRows, groupBy, printedRows, (name) => name),
            new Set(),
            0,
            Number.POSITIVE_INFINITY,
          );

    printView = createPrintView({
      className: "bx--data-table-print",
      title: options.title ?? title,
      about: options.about ?? "",
      wide: options.wide ?? "split",
      partText: printPartText,
      columns: columns.map((header) => ({
        label: header.group ? headerText(header) : String(header.value ?? ""),
        width: header.print ?? 104,
        end: header.columnAlign === "end",
        number: !header.empty && header.kind === "number",
      })),
      rows: items,
      isGroup: (row) => row instanceof RowGroup,
      getText: (row, index) => {
        const column = columns[index];
        const { key, display, summary } = column;
        if (row instanceof RowGroup) {
          if (index === 0) {
            const name = row.name || translateWithId("noGroup");
            return `${name} (${row.rows.length})`;
          }
          const total =
            summary && summarizeColumn(String(key), summary, row.rows);
          return total == null
            ? ""
            : String(displayColumnValue(column, total, locale) ?? "");
        }
        const value = resolvePath(row, key);
        return String(
          (display
            ? display(value, row)
            : displayColumnValue(column, value, locale)) ?? "",
        );
      },
      totals:
        footerCells &&
        columns.map((header) => {
          const cell = footerCells[visibleHeaders.indexOf(header)];
          return cell ? readableText(/** @type {HTMLElement} */ (cell)) : "";
        }),
    });
    container.after(printView);
  }

  function hidePrintView() {
    printView?.remove();
    printView = null;
    loadedPrintRows = null;
  }

  onMount(() => {
    const stops = [
      addPooledListener("beforeprint", showPrintView),
      addPooledListener("afterprint", hidePrintView),
    ];
    return () => {
      for (const stop of stops) stop();
      hidePrintView();
    };
  });

  /**
   * Rebuild cells for currently painted rows after batch in-place edits to
   * `rows`. Offscreen rows are computed when they enter the window.
   * @type {() => void}
   * @example
   * ```svelte
   * <DataTable bind:this={dataTable} {headers} {rows} />
   * <button on:click={() => dataTable.refreshCells()}>Refresh table</button>
   * ```
   */
  export function refreshCells() {
    refreshCount += 1;
    tableCellsByRowId = buildCellsForPaintedRows(rowsToRender ?? [], {});
  }

  /**
   * Build cell records for the painted row list, reusing cached cell objects
   * when the resolved values are unchanged.
   * @param {ReadonlyArray<Row>} paintedRows
   * @param {Record<string, ReturnType<typeof computeRowCells>>} cache
   */
  function buildCellsForPaintedRows(paintedRows, cache) {
    /** @type {Record<string, ReturnType<typeof computeRowCells>>} */
    const next = {};
    for (const row of paintedRows) {
      if (row instanceof RowGroup) continue;
      const prevCells = cache[row.id];
      const newCells = computeRowCells(row);

      if (prevCells && prevCells.length === newCells.length) {
        let allEqual = true;
        for (let i = 0; i < newCells.length; i++) {
          const a = prevCells[i];
          const b = newCells[i];
          if (
            a.key === b.key &&
            a.value === b.value &&
            a.display === b.display &&
            a.empty === b.empty &&
            a.columnMenu === b.columnMenu &&
            a.columnAlign === b.columnAlign &&
            a.kind === b.kind &&
            a.format === b.format &&
            a.editable === b.editable
          ) {
            newCells[i] = a;
          } else {
            allEqual = false;
          }
        }
        next[row.id] = allEqual ? prevCells : newCells;
      } else {
        next[row.id] = newCells;
      }
    }
    return next;
  }

  // One status region announces sorts, loading and the empty row.
  let statusText = "";
  const announceStatus = createStatusAnnouncer((text) => (statusText = text));
  let prevSortKey = sortKey;
  let prevSortDirection = sortDirection;

  // Announce each sort once from a status region. The rows are not a live
  // region: a reorder would read every row again.
  $: if (sortKey !== prevSortKey || sortDirection !== prevSortDirection) {
    const statusKey = sortDirection === "none" ? prevSortKey : sortKey;
    prevSortKey = sortKey;
    prevSortDirection = sortDirection;
    announceSort(
      sortStatusText(
        headers.find((header) => header.key === statusKey),
        sortDirection,
      ),
    );
  }

  let loadingIsSlow = false;
  const updateLoadingIsSlow = createLoadingDelay((slow) => {
    loadingIsSlow = slow;
  });
  let wasLoading = false;
  let hasLoaded = false;
  let loadingAnnounced = false;
  /** The text of a sort whose rows have not arrived. */
  let pendingSortText = "";
  /** @type {undefined | ReadonlyArray<Row>} */
  let rowsBeforeLoading;
  /** @type {undefined | ReturnType<typeof setTimeout>} */
  let loadingTextTimer;

  /**
   * Announce a sort once its rows are in the table. With `externalSort` they
   * arrive when `loading` ends. The `sort` handler that sets `loading` runs
   * after this, so wait for its value.
   * @param {string} text
   */
  async function announceSort(text) {
    if (externalSort) {
      await tick();
      if (loading) {
        pendingSortText = text;
        return;
      }
    }
    announceStatus(text);
  }

  /** @param {boolean} loading */
  function trackLoading(loading) {
    updateLoadingIsSlow(loading);
    if (loading === wasLoading) return;
    wasLoading = loading;
    clearTimeout(loadingTextTimer);
    if (loading) {
      rowsBeforeLoading = rows;
      if (typeof window === "undefined") return;
      loadingTextTimer = setTimeout(() => {
        loadingAnnounced = true;
        if (loadingText) announceStatus(loadingText);
      }, LOADING_ANNOUNCE_DELAY_MS);
      return;
    }
    const text = pendingSortText || (loadingAnnounced ? loadedText : "");
    // A request that failed leaves the same rows.
    if (text && rows !== rowsBeforeLoading) announceStatus(text);
    else if (loadingAnnounced && statusText === loadingText) statusText = "";
    pendingSortText = "";
    loadingAnnounced = false;
    hasLoaded = true;
  }

  $: trackLoading(Boolean(loading));
  $: if (rows.length > 0) hasLoaded = true;
  $: firstLoad = Boolean(loading) && !hasLoaded;
  $: selectionLocked = Boolean(loading) && loadingIsSlow;

  $: ascending = sortDirection === "ascending";
  $: sortingHeader = stableHeaders.find((header) => header.key === sortKey);
  $: sorting =
    sortKey != null &&
    (sortingHeader ? isHeaderSortable(sortingHeader) : sortable);
  $: sortPath = sortKey == null ? "" : String(sortKey);
  $: sortedRows =
    !externalSort && sorting && sortDirection !== "none"
      ? [...$tableRows].sort((a, b) => {
          const itemA = sortValueAt(a, sortPath);
          const itemB = sortValueAt(b, sortPath);
          const headerSort = sortingHeader?.sort;

          if (typeof headerSort === "function") {
            return compareValues(itemA, itemB, ascending, headerSort);
          }

          if (sort) {
            const result = sort(itemA, itemB, {
              key: sortingKey(),
              ascending,
              row_a: a,
              row_b: b,
            });
            return ascending ? result : -result;
          }
          return compareValues(itemA, itemB, ascending);
        })
      : $tableRows;
  // `"page"` sticks the header to the page instead of a box around the table.
  $: boxHeader = !!stickyHeader && stickyHeader !== "page";

  $: rowSize = (effectiveSize && ROW_SIZES[effectiveSize]) || DEFAULT_ROW_SIZE;
  $: defaultRowHeight =
    virtualize && isMounted
      ? resolveSizeToken(tbodyRef, rowSize.token, rowSize.height)
      : rowSize.height;
  $: virtualConfig = virtualize
    ? {
        itemHeight: defaultRowHeight,
        maxVisibleRows: 10,
        containerHeight: undefined,
        overscan: DEFAULT_VIRTUAL_LIST_CONFIG.overscan,
        threshold: DEFAULT_VIRTUAL_LIST_CONFIG.threshold,
        maxItems: undefined,
        ...(typeof virtualize === "object" ? virtualize : {}),
      }
    : null;

  // "hide" filtering keeps every row mounted; it is incompatible with strategies that
  // already render a bounded subset (pagination, virtualization), so fall back to
  // "remove" when either is active.
  $: hideMode =
    filterMode === "hide" && !virtualConfig && !(pageSize > 0) && !hasGroups;

  /**
   * Keeps the array when its ids did not change, so a page that binds it
   * isn't invalidated by every cell edit.
   * @param {ReadonlyArray<Row["id"]>} ids
   */
  function syncDisplayedRowIds(ids) {
    if (!sameArrayItems(displayedRowIds, ids)) displayedRowIds = ids;
  }

  $: calculatedContainerHeight = virtualConfig
    ? (virtualConfig.containerHeight ??
      (boxHeader && typeof stickyHeaderMaxHeight === "number"
        ? stickyHeaderMaxHeight
        : virtualConfig.itemHeight * virtualConfig.maxVisibleRows))
    : null;

  $: virtualScrollContainer = virtualConfig && !boxHeader;

  // With `stickyHeader`, the `<section>` around the table scrolls.
  $: stickyMaxHeight = boxHeader
    ? toCssLength(stickyHeaderMaxHeight ?? calculatedContainerHeight)
    : undefined;

  // A search can leave fewer pages than `page`. `page` itself stays, so the
  // table goes back to it once the search is cleared.
  $: shownPage = clampPage(page, $tableRows.length, pageSize);

  // Ignore pagination when virtualization is enabled.
  $: displayedRows = virtualConfig
    ? $tableRows
    : getDisplayedRows($tableRows, shownPage, pageSize);
  $: displayedSortedRows = virtualConfig
    ? sortedRows
    : getDisplayedRows(sortedRows, shownPage, pageSize);

  $: hasGroups = groupBy !== undefined;
  $: isPaged = !virtualConfig && page > 0 && pageSize > 0;
  // On a page, a collapsed group would still take up the room of its rows.
  $: groupsCollapse = hasGroups && !isPaged;
  $: collapsedGroupsSet = new Set(groupsCollapse ? collapsedGroups : []);

  /** @type {ReadonlyArray<RowGroup<Row>>} */
  const NO_GROUPS = [];
  // A sort moves rows inside their group, or the groups when it sorts by them.
  $: groups =
    groupBy === undefined
      ? NO_GROUPS
      : groupRows(
          sortedRows,
          groupBy,
          sorting && sortKey === groupBy ? sortedRows : stableRows,
          (name) => groupId(id, name),
        );
  $: syncDisplayedRowIds(
    (hasGroups
      ? groups.flatMap(({ name, rows }) =>
          collapsedGroupsSet.has(name) ? [] : rows,
        )
      : hideMode
        ? sortedRows.filter((row) => matchedRowIdsSet.has(row.id))
        : sortedRows
    ).map((row) => row.id),
  );
  $: allGroupsCollapsed =
    groups.length > 0 &&
    groups.every((group) => collapsedGroupsSet.has(group.name));

  /**
   * A number for each group name, so a heading keeps its element, and the
   * focus in it, when the groups change places.
   * @type {Map<string, number>}
   */
  const groupNumbers = new Map();

  /**
   * @param {string} tableId
   * @param {string} name
   */
  function groupId(tableId, name) {
    const number = groupNumbers.get(name) ?? groupNumbers.size;
    groupNumbers.set(name, number);
    return `${tableId}-group-${number}`;
  }

  /** Counts `refreshRow` and `refreshCells`, which can change a total. */
  let refreshCount = 0;
  $: groupTotals = totalsByGroup(groups, visibleHeaders, refreshCount);

  /**
   * @param {ReadonlyArray<RowGroup<Row>>} groups
   * @param {ReadonlyArray<DataTableHeader<Row>>} headers
   * @param {number} _refreshCount
   * @returns {Map<string, Record<string, DataTableValue>>}
   */
  function totalsByGroup(groups, headers, _refreshCount) {
    return new Map(
      groups.map((group) => {
        /** @type {Record<string, DataTableValue>} */
        const totals = {};
        for (const header of headers) {
          if (header.empty || header.summary === undefined) continue;
          totals[header.key] = summarizeColumn(
            header.key,
            header.summary,
            group.rows,
          );
        }
        return [group.id, totals];
      }),
    );
  }

  /** @param {RowGroup<Row>} group */
  function toggleGroup({ name }) {
    const collapsed = !collapsedGroupsSet.has(name);
    collapsedGroups = collapsed
      ? [...collapsedGroups, name]
      : collapsedGroups.filter((group) => group !== name);
    dispatch("click:group", { group: name, collapsed });
  }

  function toggleAllGroups() {
    collapsedGroups = allGroupsCollapsed
      ? []
      : groups.map((group) => group.name);
  }

  $: selectableIdsIn = selectableIdsWithout(nonSelectableRowIdsSet);

  /** @param {Set<Row["id"]>} nonSelectableIds */
  function selectableIdsWithout(nonSelectableIds) {
    return /** @param {RowGroup<Row>} group */ (group) =>
      group.rows.map((row) => row.id).filter((id) => !nonSelectableIds.has(id));
  }

  /**
   * @param {RowGroup<Row>} group
   * @param {boolean} selected
   */
  function selectGroup(group, selected) {
    const next = new Set(selectedRowIds);
    for (const rowId of selectableIdsIn(group)) {
      if (selected) next.add(rowId);
      else next.delete(rowId);
    }
    selectedRowIds = [...next];
  }

  /**
   * Headings render in the same list as rows. `RowGroup` tells them apart.
   * @type {ReadonlyArray<Row>}
   */
  $: rowsToVirtualize = hasGroups
    ? /** @type {ReadonlyArray<Row>} */ (
        /** @type {unknown} */ (
          flattenGroups(
            groups,
            collapsedGroupsSet,
            isPaged ? (shownPage - 1) * pageSize : 0,
            isPaged ? shownPage * pageSize : Number.POSITIVE_INFINITY,
          )
        )
      )
    : sorting
      ? displayedSortedRows
      : displayedRows;

  // Headings don't count in the index a row's slots and classes get.
  $: rowIndexById = hasGroups
    ? new Map(
        rowsToVirtualize
          .filter((row) => !(row instanceof RowGroup))
          .map((row, index) => [row.id, index]),
      )
    : null;
  $: virtualData = virtualConfig
    ? virtualizeUtil({
        items: rowsToVirtualize,
        scrollTop: tableBodyScrollTop,
        itemHeight: virtualConfig.itemHeight,
        containerHeight: calculatedContainerHeight ?? 0,
        overscan: virtualConfig.overscan,
        threshold: virtualConfig.threshold,
        maxItems: virtualConfig.maxItems,
      })
    : null;

  // Recalculate virtual data when expanded rows change
  $: if (virtualConfig && prevExpandedRowIds.length !== expandedRowIds.length) {
    prevExpandedRowIds = [...expandedRowIds];
    tick().then(() => {
      const scrollContainer = boxHeader ? tableRef : scrollContainerRef;
      if (scrollContainer) {
        tableBodyScrollTop = scrollContainer.scrollTop || 0;
      }
    });
  }

  $: if (reorderable) lazyDataTableReorder.load();
  $: sortDecides = sorting && sortDirection !== "none";

  /** @type {HTMLTableSectionElement | null} */
  let tbodyRef = null;
  /** @type {Row["id"] | undefined} */
  let draggedRowId;

  $: rowHeaderColumn =
    stableHeaders.find((header) => !header.empty && header.key === rowHeader) ??
    stableHeaders.find((header) => !header.empty);

  /**
   * What the handle and the announcements call a row.
   * @param {Row} row
   */
  function rowName(row) {
    const value = rowHeaderColumn && resolvePath(row, rowHeaderColumn.key);
    const display =
      /** @type {((value: unknown, row: Row) => unknown) | undefined} */ (
        rowHeaderColumn?.display
      );
    return String((display ? display(value, row) : value) ?? row.id);
  }

  $: if (hasEditing) {
    lazyDataTableEdit.load();
    lazyDataTableEditField.load();
  }
  $: canOpenRows = Boolean($lazyDataTableEdit && $lazyDataTableEditField);
  $: nonEditableRowIdsSet = new Set(nonEditableRowIds);

  /** @type {any} */
  let editRef = null;
  // The open row shows its messages once the reader tried to leave it.
  let editChecked = false;

  // As high as the row. A tall row takes the largest one.
  /** @type {Record<string, "xs" | "sm" | "md">} */
  const FIELD_SIZES = { compact: "xs", short: "sm", medium: "md" };
  $: buttonSize = effectiveSize ? FIELD_SIZES[effectiveSize] : undefined;
  /** @type {"xs" | "sm" | "md" | "lg"} */
  $: fieldSize = buttonSize ?? "lg";

  /**
   * @param {Row} row
   * @param {Record<string, Record<string, DataTableValue>>} values
   * @param {((row: Row) => Record<string, import("./row-edit.js").RowMessage>) | undefined} validate
   * @param {boolean} isOpen
   * @param {boolean} isChecked
   */
  function rowMessagesOf(row, values, validate, isOpen, isChecked) {
    if (isOpen ? !isChecked : !values?.[row.id]) return null;
    return messagesOf(validate, row);
  }

  /**
   * The columns before a message, which starts below the first cell that it
   * is about. A pinned cell isn't above its place in the table.
   * @param {import("./row-edit.js").RowMessages} messages
   * @param {ReadonlyArray<DataTableHeader<Row>>} headers
   * @param {number} leading
   * @param {import("./pinned-columns.js").Pins | null} pins
   */
  function messageOffset(messages, headers, leading, pins) {
    const about = { ...messages.errors, ...messages.warnings };
    const at = headers.findIndex(({ key }) => key in about);
    return at < 0 || pins?.columns[headers[at].key] ? 0 : leading + at;
  }

  /** @param {string} key */
  function headerNameOf(key) {
    const header = visibleHeaders.find((header) => header.key === key);
    return header ? headerText(header) : key;
  }

  /**
   * @param {Row["id"]} rowId
   * @param {string} key
   */
  function setterOf(rowId, key) {
    return /** @param {DataTableValue} value */ (value) =>
      editRef?.set(rowId, key, value);
  }

  /**
   * What a changed cell held.
   * @param {any} cell
   * @param {Row} saved
   */
  function changedText(cell, saved) {
    const value = resolvePath(saved, cell.key);
    if (value === "" || value == null) return translateWithId("cellWasEmpty");
    return translateWithId("cellWas", {
      value: cellText({ ...cell, value }, saved, locale),
    });
  }

  /**
   * The rows that one can change places with: all, or its group.
   * @param {Row["id"]} id
   * @returns {ReadonlyArray<Row>}
   */
  function reorderPeers(id) {
    if (groupBy === undefined) return rows;
    const row = rows.find((row) => row.id === id);
    if (!row) return [];
    const name = groupNameOf(row, groupBy);
    return rows.filter((row) => groupNameOf(row, groupBy) === name);
  }

  function clearSort() {
    const applies = dispatch(
      "sort",
      { key: null, direction: "none" },
      { cancelable: true },
    );
    if (!applies) return;
    sortDirection = "none";
    sortKey = null;
  }

  /**
   * The row under a finger has to stay in the page while a virtualized table
   * scrolls, or the browser ends the touch. It keeps its side of the window,
   * since moving its element ends the touch too.
   * @param {ReadonlyArray<Row>} visible
   * @param {Row | undefined} dragged
   * @param {"above" | "below" | null} side
   */
  function withDraggedRow(visible, dragged, side) {
    if (!dragged || side === null) return visible;
    return side === "above" ? [dragged, ...visible] : [...visible, dragged];
  }

  $: draggedIndex =
    draggedRowId === undefined || !virtualData?.isVirtualized
      ? -1
      : rowsToVirtualize.findIndex((row) => row.id === draggedRowId);
  /** @type {"above" | "below" | null} */
  $: draggedSide =
    draggedIndex === -1 || !virtualData
      ? null
      : draggedIndex < virtualData.startIndex
        ? "above"
        : draggedIndex >= virtualData.endIndex
          ? "below"
          : null;

  $: rowsToRender = virtualData?.isVirtualized
    ? withDraggedRow(
        virtualData.visibleItems,
        rowsToVirtualize[draggedIndex],
        draggedSide,
      )
    : rowsToVirtualize;

  /**
   * A row's value at a sort key: one of its cell values.
   * @param {Row} row
   * @param {string} path
   * @returns {DataTableSortValue<Row>}
   */
  function sortValueAt(row, path) {
    return /** @type {DataTableSortValue<Row>} */ (resolvePath(row, path));
  }

  /**
   * The key a sort runs by: set whenever `sorting` is.
   * @returns {DataTableKey<Row>}
   */
  function sortingKey() {
    return /** @type {DataTableKey<Row>} */ (sortKey);
  }

  /**
   * Every id a live row block renders comes from these rows, so `get` finds it.
   * @param {ReadonlyArray<Row>} rows
   * @param {ReadonlyArray<RowGroup<Row>>} groups
   * @returns {{ get(id: Row["id"]): Row } & Map<Row["id"], Row>}
   */
  function indexRowsById(rows, groups) {
    const index = new Map(rows.map((row) => [row.id, row]));
    for (const group of groups) {
      index.set(group.id, /** @type {Row} */ (/** @type {unknown} */ (group)));
    }
    return /** @type {{ get(id: Row["id"]): Row } & Map<Row["id"], Row>} */ (
      index
    );
  }

  // The row `{#each}` blocks iterate ids, not row objects. Svelte 5's legacy
  // mode treats every object item as changed whenever the list is reassigned,
  // so iterating rows re-ran every row's and cell's props on each sort or
  // filter. Ids compare by value: a reorder only moves rows. `rowById`
  // follows `stableRows`, so a new `rows` array still refreshes every row.
  /** @type {ReturnType<typeof indexRowsById>} */
  let rowById;
  // The previous `rowById` lookup. With `experimental.async`, a removed row's
  // block re-reads its `{@const}`s once before it is destroyed, after
  // `rowById` has dropped its id. It reads its row from here instead.
  /** @type {undefined | ReturnType<typeof indexRowsById>} */
  let retiredRowById;
  /** @type {undefined | ReadonlyArray<Row>} */
  let indexedRows;
  /** @type {undefined | ReadonlyArray<RowGroup<Row>>} */
  let indexedGroups;
  /** @type {ReadonlyArray<Row["id"]>} */
  let rowIdsToRender = [];

  /**
   * Set the painted ids and the lookup the row blocks read them from in one
   * place. With `experimental.async`, Svelte can render between two `$:`
   * statements, so a lookup kept by a separate statement could miss ids the
   * row blocks already iterate.
   *
   * A `rows` array changed without Svelte seeing it (`rows.push(row)` with
   * no `rows = rows`) still paints its current rows on the next sort or
   * page change, but `stableRows` missed them. Those are indexed too.
   * @param {ReadonlyArray<Row>} painted
   * @param {ReadonlyArray<Row>} rows `stableRows`
   * @param {ReadonlyArray<RowGroup<Row>>} groups
   */
  function indexRenderedRows(painted, rows, groups) {
    let next =
      rows === indexedRows && groups === indexedGroups
        ? rowById
        : indexRowsById(rows, groups);
    indexedRows = rows;
    indexedGroups = groups;
    if (!painted.every((row) => next.get(row.id) === row)) {
      next = indexRowsById(rows, groups);
      for (const row of painted) next.set(row.id, row);
    }
    if (next !== rowById) {
      retiredRowById = rowById;
      rowById = next;
    }
    rowIdsToRender = painted.map((row) => row.id);
  }

  $: indexRenderedRows(rowsToRender, stableRows, groups);

  /**
   * Both lookups are arguments so the row blocks track them.
   * @param {Row["id"]} id
   * @param {ReturnType<typeof indexRowsById>} current
   * @param {undefined | ReturnType<typeof indexRowsById>} retired
   * @returns {Row}
   */
  function lookUpRow(id, current, retired) {
    return current.get(id) ?? /** @type {Row} */ (retired?.get(id));
  }

  // Walk the painted window, not `rows`. Virtualized and paginated tables
  // otherwise allocate cell records for every row on each `rows`/headers
  // invalidation. Compare against `stableRows`/`visibleHeaders`, not the raw
  // props: both are fresh references on every prop invalidation (Svelte
  // treats every object/array prop write as changed), so comparing against
  // the raw prop would defeat the guards above and rebuild every cell for a
  // new-but-equal `rows` or `headers`. `visibleHeaders` still changes
  // reference when `columnHidden` is toggled in place, so that case keeps
  // rebuilding cells.
  $: if (
    stableRows !== prevRows ||
    visibleHeaders !== prevVisibleHeaders ||
    changes !== prevChanges ||
    paintedRowListChanged(rowsToRender, prevRowsToRender)
  ) {
    const nextCells = buildCellsForPaintedRows(
      rowsToRender ?? [],
      tableCellsByRowId,
    );
    // A reorder (sort) reuses every row's cell array. Keep the old record
    // then, so the per-row cell `{#each}` blocks don't re-run.
    if (!sameCellRecords(nextCells, tableCellsByRowId)) {
      tableCellsByRowId = nextCells;
    }
    prevRows = stableRows;
    prevVisibleHeaders = visibleHeaders;
    prevChanges = changes;
    prevRowsToRender = rowsToRender;
  }

  // In "hide" mode hidden rows still occupy `:nth-child` positions, which breaks
  // Carbon's CSS zebra striping. Recompute parity over the visible (matched) rows and
  // drive striping with a data attribute the stylesheet keys off instead. Group
  // headings do the same, and the stripes start again after each. So does the
  // message below a row.
  $: zebraVisibleEvenIds =
    (hideMode || hasGroups || hasEditing) && zebra
      ? (() => {
          const set = new Set();
          let visibleIndex = 0;
          for (const row of rowsToVirtualize) {
            if (row instanceof RowGroup) visibleIndex = 0;
            if (!matchedRowIdsSet.has(row.id)) continue;
            visibleIndex += 1;
            if (visibleIndex % 2 === 0) set.add(row.id);
          }
          return set;
        })()
      : null;

  $: hasCustomHeaderWidth = visibleHeaders.some(
    (header) => header.width ?? header.minWidth,
  );

  /**
   * The widths while a column is dragged.
   * @type {Record<string, number> | null}
   */
  let liveWidths = null;
  $: widths = liveWidths ?? columnWidths ?? {};
  $: sized = visibleHeaders.some(({ key }) => widths[key] !== undefined);
  /**
   * The table has fixed columns once one has a width in pixels, and its own
   * width no longer spreads over them.
   * @type {(header: DataTableHeader<Row>) => string | undefined}
   */
  $: columnStyle = sized
    ? (header) => `width: ${columnWidth(header, widths)}`
    : formatHeaderWidth;
  $: headerStyle = sized ? () => undefined : formatHeaderWidth;
  /** @type {(header: DataTableHeader<Row>) => { width?: number; min: number; max: number } | undefined} */
  $: resizeOf = (header) =>
    isResizable(header, resizable)
      ? { width: widths[header.key], ...columnBounds(header) }
      : undefined;
  $: hasResizable = visibleHeaders.some((header) =>
    isResizable(header, resizable),
  );
  $: if (hasResizable) lazyDataTableResize.load();

  /**
   * @param {DataTableHeader<Row>} header
   * @param {boolean} resizable
   */
  function isResizable(header, resizable) {
    return !header.empty && (header.columnResizable ?? resizable);
  }

  /** @param {{ key: string | null; width: number | null; widths: Record<string, number> }} detail */
  function resize(detail) {
    const key = /** @type {DataTableKey<Row> | null} */ (detail.key);
    if (dispatch("resize", { ...detail, key }, { cancelable: true })) {
      columnWidths = detail.widths;
    }
  }

  /** @type {{ fitAll: () => void; fitColumn: (key: string) => void } | null} */
  let resizeRef = null;
  $: columnSizing.set(
    hasResizable && resizeRef
      ? {
          canFit: (key) =>
            visibleHeaders.some(
              (header) => header.key === key && isResizable(header, resizable),
            ),
          fit(key) {
            if (key === undefined) resizeRef?.fitAll();
            else resizeRef?.fitColumn(key);
          },
          reset() {
            if (Object.keys(columnWidths ?? {}).length === 0) return;
            resize({ key: null, width: null, widths: {} });
          },
        }
      : null,
  );

  // Calculate total columns for spacer rows and expanded row cells
  // Only rows have a handle and only headings an arrow, so they share a column.
  $: groupsShareHandles =
    reorderable && groupsCollapse && !expandable && !hasRowDecorator;
  $: hasHandleColumn = reorderable && !groupsShareHandles;
  $: leadingNames = [
    ...(hasHandleColumn ? [REORDER] : []),
    ...(hasRowDecorator ? [DECORATOR] : []),
    ...(expandable || groupsCollapse ? [EXPAND] : []),
    ...(isSelectionEnabled ? [SELECTION] : []),
  ];
  $: leadingColumns = leadingNames.length;
  $: totalColumns = leadingColumns + visibleHeaders.length;

  $: pins = pinColumns(visibleHeaders, leadingNames);
  $: startPinned = pins !== null && Object.keys(pins.leading).length > 0;
  /**
   * The widths that the pinned columns have, and the room of the table.
   * @type {{ widths: Record<string, number>; room: number } | null}
   */
  let pinSizes = null;
  let stopObservingPins = noop;

  /**
   * @param {HTMLElement | null} root
   * @param {import("./pinned-columns.js").Pins | null} nextPins
   */
  async function watchPins(root, nextPins) {
    stopObservingPins();
    stopObservingPins = noop;
    if (!root || !nextPins) return;
    await tick();
    if (nextPins !== pins || !root.isConnected) return;
    stopObservingPins = observePins(root, nextPins, id, (sizes) => {
      if (!deepEqual(sizes, pinSizes)) pinSizes = sizes;
    });
  }

  $: watchPins(scrollContainerRef, pins);

  onMount(() => () => stopObservingPins());

  /**
   * Until the columns are measured, as on a server, their own widths have to
   * do. A width in pixels is exact.
   * @param {Record<string, number>} widths
   * @param {typeof pinSizes} sizes
   * @returns {(name: string) => string | null | undefined}
   */
  function pinnedWidth(widths, sizes) {
    return (name) => {
      const width = widths[name] ?? sizes?.widths[name];
      if (width !== undefined) return `${width}px`;
      const header = visibleHeaders.find(({ key }) => key === name);
      return header ? (header.width ?? header.minWidth) : LEADING_WIDTHS[name];
    };
  }

  $: pinnedStyle = pins
    ? pinnedOffsets(pins, pinnedWidth(widths, pinSizes))
    : undefined;

  /**
   * @param {string[]} names
   * @param {NonNullable<typeof pinSizes>} sizes
   */
  function totalWidth(names, { widths }) {
    return names.reduce((sum, name) => sum + (widths[name] ?? 0), 0);
  }

  $: held =
    pins && pinSizes
      ? heldPins(
          pinSizes.room,
          totalWidth(pins.start, pinSizes),
          totalWidth(pins.end, pinSizes),
        )
      : { start: true, end: true };
  // Declared after `leadingColumns`: above it, Svelte would run that and what
  // it reads early, before the statements that compare `rows` with the last.
  $: headerRows = buildHeaderRows(
    headerRuns,
    hasHeaderGroups,
    leadingColumns > 0,
    id,
  );

  $: hasPriorities = columnHeaders.some(
    (header) => header.priority !== undefined,
  );

  /**
   * Room the columns need, by key.
   * @type {Map<string, number>}
   */
  const neededWidths = new Map();
  let leadingWidth = 0;
  let availableWidth = 0;
  /** @type {ReadonlyArray<Row> | null} */
  let measuredRows = null;
  let measureQueued = false;

  function tableElement() {
    return scrollContainerRef?.querySelector("table") ?? null;
  }

  function measureColumnWidths() {
    const table = tableElement();
    if (!table?.tHead || availableWidth === 0) return;
    const widths = measureColumns(table);
    // Other rows can be narrower. With the same rows, such as on the next
    // page, a column keeps its widest, so it doesn't come and go.
    const keepWidest = measuredRows === stableRows;
    measuredRows = stableRows;
    leadingWidth = 0;
    for (const [rowIndex, headerRow] of headerRows.entries()) {
      const cells = [...table.tHead.rows[rowIndex].cells];
      const leading = rowIndex === 0 ? leadingColumns : 0;
      for (const cell of cells.slice(0, leading)) {
        leadingWidth += widths.get(cell) ?? 0;
      }
      for (const [index, { header }] of headerRow.cells.entries()) {
        if (!header || columnWidths?.[header.key] !== undefined) continue;
        const width = widths.get(cells[leading + index]) ?? 0;
        neededWidths.set(
          header.key,
          keepWidest
            ? Math.max(width, neededWidths.get(header.key) ?? 0)
            : width,
        );
      }
    }
  }

  function dropColumns() {
    if (availableWidth === 0) return;
    const next = fitColumns({
      columns: columnHeaders.map((header) => ({
        key: header.key,
        priority: header.priority,
        width: columnWidths?.[header.key] ?? neededWidths.get(header.key) ?? 0,
      })),
      available: availableWidth - leadingWidth,
      dropped: droppedKeys,
    });
    if (sameIds(next, droppedKeys)) return;
    droppedKeys = next;
    dispatch("columns", {
      shown: shownHeaders.filter((header) => !next.has(header.key)),
      dropped: columnHeaders.filter((header) => next.has(header.key)),
    });
  }

  /** @param {...unknown} _changes */
  function queueMeasure(..._changes) {
    if (measureQueued) return;
    measureQueued = true;
    // Before the browser paints, once the change is in the DOM.
    tick().then(() => {
      measureQueued = false;
      if (hasPriorities) measureColumnWidths();
      dropColumns();
    });
  }

  // A virtual table's rows change as it scrolls. It measures the first ones,
  // and again when one that comes in doesn't fit.
  $: if ((hasPriorities || droppedKeys.size > 0) && scrollContainerRef) {
    queueMeasure(
      visibleHeaders,
      effectiveSize,
      leadingColumns,
      firstLoad,
      columnWidths,
      virtualData?.isVirtualized ? stableRows : tableCellsByRowId,
    );
  }

  // The box to watch and the table can change with `stickyHeader`.
  function observeWidth() {
    stopObservingWidth();
    stopObservingWidth = noop;
    const table = tableElement();
    const scroller = table?.parentElement;
    // With `useStaticWidth` the container is as wide as its columns.
    const box = useStaticWidth
      ? scroller?.closest(".bx--data-table-container")?.parentElement
      : scroller;
    if (!hasPriorities || !table || !box) return;
    const stopBox = observeResize(box, ({ contentRect }) => {
      // 0 while the table is hidden, such as in a closed tab.
      if (contentRect.width === 0) return;
      const first = availableWidth === 0;
      availableWidth = contentRect.width;
      if (first) measureColumnWidths();
      dropColumns();
    });
    // Content that grew by itself, such as a font or an image that loaded.
    const stopTable = observeResize(table, ({ contentRect }) => {
      if (availableWidth === 0 || contentRect.width - availableWidth <= 1) {
        return;
      }
      measureColumnWidths();
      dropColumns();
    });
    stopObservingWidth = () => {
      stopBox();
      stopTable();
    };
  }

  /** @param {...unknown} _changes */
  function queueObserve(..._changes) {
    tick().then(observeWidth);
  }

  let stopObservingWidth = noop;
  // Read in a function, so that setting it doesn't run the statement again.
  function isObservingWidth() {
    return stopObservingWidth !== noop;
  }
  $: if (hasPriorities || isObservingWidth()) {
    queueObserve(hasPriorities, scrollContainerRef, boxHeader, useStaticWidth);
  }
  onMount(() => () => stopObservingWidth());

  // No rows are displayed: `rows` is empty, or a filter left nothing. Which
  // of the two picks the slot and text.
  $: noRowsShown =
    rowsToVirtualize.length === 0 || (hideMode && matchedRowIdsSet.size === 0);
  /** @type {null | "empty" | "noResults"} */
  $: emptyKind = noRowsShown
    ? rows.length === 0 && !(externalFilter && filters.some(isFilterActive))
      ? "empty"
      : "noResults"
    : null;
  // An empty text with no slot renders no row.
  $: emptyRowShown =
    !firstLoad &&
    (emptyKind === "empty"
      ? Boolean($$slots.empty) || emptyText !== ""
      : emptyKind === "noResults" &&
        (Boolean($$slots.noResults) || noResultsText !== ""));

  /** @type {null | HTMLElement} */
  let emptyRef = null;
  /** The text of the empty row last copied into the status region. */
  let emptyStatus = "";
  $: syncEmptyStatus(emptyRowShown, emptyKind, emptyText, noResultsText);

  /**
   * Copy the empty row's text into the status region a tick after the row
   * renders. The region is mounted with the table, since screen readers
   * often skip a region that appears together with its text. Leaving the
   * empty state clears the text only if a sort has not replaced it.
   * @param {boolean} shown
   * @param {...unknown} _inputs - Other inputs that change the text.
   */
  async function syncEmptyStatus(shown, ..._inputs) {
    await tick();
    const text = shown && emptyRef ? readableText(emptyRef) : "";
    if (text) {
      emptyStatus = text;
      announceStatus(text);
    } else if (emptyStatus) {
      if (statusText === emptyStatus) statusText = "";
      emptyStatus = "";
    }
  }

  // Rest props go on the container, but naming and description belong on
  // the `table`. `Table` joins them with the title and description ids.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));

  /**
   * Dispatch `sort`, and sort unless a handler cancels it.
   * @param {DataTableKey<Row>} key
   * @param {"none" | "ascending" | "descending"} direction
   */
  function sortColumn(key, direction) {
    const nextSortKey = direction === "none" ? null : key;
    const applySort = dispatch(
      "sort",
      { key: nextSortKey, direction },
      { cancelable: true },
    );
    if (applySort) {
      sortDirection = direction;
      sortKey = nextSortKey;
    }
  }

  /**
   * Sort on a header click and dispatch the header click events.
   * @param {Event} event
   * @param {DataTableNonEmptyHeader<Row> | DataTableComputedHeader<Row>} header
   */
  function handleHeaderClick(event, header) {
    // The header menu's own clicks, which a header that can't sort also gets,
    // and the resize handle's.
    if (
      event.target instanceof Element &&
      event.target.closest(".bx--table-header__menu, .bx--table-resize__handle")
    ) {
      return;
    }

    dispatch("click", { header });

    // A computed column never sorts: it has no value to sort by.
    if (header.sort !== false && isHeaderSortable(header)) {
      const currentSortDirection =
        sortKey === header.key ? sortDirection : "none";
      const effectiveSortAlways = header.sortAlways ?? sortAlways;
      /** @type {Record<"none" | "ascending" | "descending", "none" | "ascending" | "descending">} */
      const sortDirectionMap = effectiveSortAlways
        ? {
            none: "ascending",
            ascending: "descending",
            descending: "ascending",
          }
        : {
            none: "ascending",
            ascending: "descending",
            descending: "none",
          };
      const nextSortDirection = sortDirectionMap[currentSortDirection];
      sortColumn(header.key, nextSortDirection);
      dispatch("click:header", {
        header,
        sortDirection: nextSortDirection,
        target: event.target,
        currentTarget: event.currentTarget,
      });
    } else {
      dispatch("click:header", {
        header,
        target: event.target,
        currentTarget: event.currentTarget,
      });
    }
  }

  $: hasRowDecorator = $$slots.rowDecorator;

  // The title decorator has no AI surface, so its state is not read.
  const titleAILabelState = { set() {} };

  /**
   * AI label state per row id, set by an `AILabel` in the `rowDecorator`
   * slot. Mutated in place: a Map is always "changed" to Svelte, so `set`
   * still notifies. `set` skips an unchanged value, since every row reads
   * the store.
   * @type {Map<Row["id"], "active" | "revert">}
   */
  const rowAILabelMap = new Map();
  const rowAILabelStates = writable(rowAILabelMap);
  /** @type {Map<Row["id"], { set: (value: undefined | "active" | "revert") => void }>} */
  const rowAILabelSetters = new Map();

  /**
   * Text written by `Intl` is in its locale's direction. Other text shows its
   * own, and one without letters, such as "−802", reads from the left.
   * @param {{ value: unknown; display?: unknown }} cell
   * @param {string | undefined} locale
   */
  function numberDirection({ value, display }, locale) {
    return !display && typeof value === "number"
      ? localeDirection(locale)
      : "auto";
  }

  /**
   * @param {{ value: any; display?: (value: any, row: any) => any; format?: Intl.NumberFormatOptions }} cell
   * @param {Row | undefined} row
   * @param {string | undefined} locale
   */
  function numberText(cell, row, locale) {
    return cell.display
      ? cell.display(cell.value, row)
      : formatNumberValue(cell.value, cell.format, locale);
  }

  /**
   * What the table writes in a cell, for the `cell` slot.
   * @param {{ value: any; kind?: string; display?: (value: any, row: any) => any; format?: Intl.NumberFormatOptions }} cell
   * @param {Row | undefined} row
   * @param {string | undefined} locale
   */
  function cellText(cell, row, locale) {
    const text =
      cell.kind === "number"
        ? numberText(cell, row, locale)
        : cell.display
          ? cell.display(cell.value, row)
          : cell.value;
    return text == null ? "" : String(text);
  }

  /**
   * Resolve `cellClass` for one body cell. Rows come from a lookup by id,
   * so `row` is typed as possibly missing.
   * @param {DataTableCellClass<Row> | undefined} cellClass
   * @param {Omit<DataTableCellClassArgs<Row>, "row"> & { row: Row | undefined }} args
   * @returns {string | undefined}
   */
  function resolveCellClass(cellClass, { row, ...args }) {
    if (typeof cellClass !== "function") return cellClass;
    return row ? cellClass({ row, ...args }) : undefined;
  }

  /**
   * @param {DataTableCellClass<Row> | undefined} cellClass
   * @param {import("./pinned-columns.js").Pins | null} pins
   * @param {{ row: Row | undefined; rowIndex: number; selected: boolean; expanded: boolean }} args
   * @returns {(cell: DataTableCell<Row> & { kind?: string; columnAlign?: string }, cellIndex: number) => string | undefined}
   */
  function cellClassOf(cellClass, pins, args) {
    return (cell, cellIndex) =>
      joinClasses(
        columnClass(cell, pins?.columns[cell.key]),
        resolveCellClass(cellClass, { ...args, cell, cellIndex }),
      );
  }

  /** @param {EventTarget | null} target */
  function inEditField(target) {
    return (
      target instanceof Element &&
      target.closest(".bx--table-cell__field, .bx--table-column-edit") !== null
    );
  }

  /**
   * @param {MouseEvent & { currentTarget: EventTarget & HTMLTableCellElement }} event
   * @param {Row | undefined} row
   * @param {DataTableCell<Row> & { empty?: boolean }} cell
   */
  function clickCell(event, row, cell) {
    if (cell.empty || !row || inEditField(event.target)) return;
    dispatch("click", { row, cell });
    dispatch("click:cell", {
      cell,
      target: event.target,
      currentTarget: event.currentTarget,
    });
  }

  /** @param {Row["id"]} rowId */
  function rowAILabelState(rowId) {
    let setter = rowAILabelSetters.get(rowId);
    if (!setter) {
      setter = {
        set(value) {
          if (rowAILabelMap.get(rowId) === value) return;
          rowAILabelStates.update((states) => {
            if (value === undefined) states.delete(rowId);
            else states.set(rowId, value);
            return states;
          });
        },
      };
      rowAILabelSetters.set(rowId, setter);
    }
    return setter;
  }
</script>

<TableContainer {id} {useStaticWidth} {...wrapperProps}>
  {#if title || $$slots.titleChildren || description || $$slots.descriptionChildren || $$slots.decorator}
    <div class:bx--data-table-header={true}>
      {#if title || $$slots.titleChildren}
        <slot
          name="titleChildren"
          props={{ class: "bx--data-table-header__title" }}
        >
          <svelte:element
            this={headingTag}
            id={titleId}
            class:bx--data-table-header__title={true}
          >
            {title}
          </svelte:element>
        </slot>
      {/if}
      {#if description || $$slots.descriptionChildren}
        <slot
          name="descriptionChildren"
          props={{ class: "bx--data-table-header__description" }}
        >
          <p id={descriptionId} class:bx--data-table-header__description={true}>
            {description}
          </p>
        </slot>
      {/if}
      {#if $$slots.decorator}
        <Decorator
          class="bx--data-table-header__decorator"
          state={titleAILabelState}
          labelSize="xs"
        >
          <slot name="decorator" />
        </Decorator>
      {/if}
    </div>
  {/if}
  <slot />
  <div
    bind:this={scrollContainerRef}
    use:formReset={handleFormReset}
    class:bx--data-table-virtual={virtualScrollContainer}
    class:bx--data-table-pins--start={pins !== null && held.start}
    class:bx--data-table-pins--end={pins !== null && held.end}
    style:max-height={virtualScrollContainer
      ? `${calculatedContainerHeight}px`
      : undefined}
    style:overflow-y={virtualScrollContainer ? "auto" : undefined}
    on:scroll={virtualScrollContainer ? handleScroll : undefined}
  >
    <Table
      bind:ref={tableRef}
      zebra={zebra && !hideMode && !hasGroups && !hasEditing}
      size={effectiveSize}
      stickyHeader={boxHeader ||
        (stickyHeader === "page" && !virtualConfig && "page")}
      {sortable}
      {useStaticWidth}
      fixedLayout={fixedLayout || sized}
      labelledBy={hasTitle ? titleId : undefined}
      describedBy={hasDescription ? descriptionId : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      aria-busy={loading ? "true" : undefined}
      tableStyle={[
        sized
          ? "table-layout: fixed; width: 0; min-width: 0; overflow-wrap: break-word"
          : fixedLayout && "table-layout: fixed",
        pinnedStyle,
      ]
        .filter(Boolean)
        .join("; ") || undefined}
      containerStyle={stickyMaxHeight
        ? `max-height: ${stickyMaxHeight}`
        : undefined}
    >
      {#if hasHeaderGroups}
        {#if leadingColumns > 0}
          <colgroup span={leadingColumns}></colgroup>
        {/if}
        {#each headerRuns as run (run.headers[0].key)}
          <colgroup class:bx--table-column-group={run.group !== undefined}>
            {#each run.headers as header (header.key)}
              <col style={columnStyle(header)} />
            {/each}
          </colgroup>
        {/each}
      {:else if hasCustomHeaderWidth || sized}
        <colgroup>
          {#if hasHandleColumn}
            <col />
          {/if}
          {#if hasRowDecorator}
            <col />
          {/if}
          {#if expandable || groupsCollapse}
            <col />
          {/if}
          {#if isSelectionEnabled}
            <col />
          {/if}
          {#each visibleHeaders as header (header.key)}
            <col style={columnStyle(header)} />
          {/each}
        </colgroup>
      {/if}
      <TableHead
        class={joinClasses(
          hasHeaderGroups ? "bx--table-head--grouped" : undefined,
          $$slots.headerBelow ? "bx--table-head--below" : undefined,
        )}
        style={virtualScrollContainer
          ? `position: sticky; top: 0; z-index: ${pins ? 3 : 1};`
          : undefined}
      >
        {#each headerRows as headerRow (headerRow.id)}
          <TableRow>
            {#if headerRow.id === "top"}
              {#if hasHandleColumn}
                <th
                  scope="col"
                  rowspan={headerRowSpan}
                  class:bx--table-reorder={true}
                  class:bx--table-column--pinned-start={startPinned}
                  style={pins?.leading[REORDER]}
                >
                  <span class:bx--visually-hidden={true}
                    >{translateWithId("reorderColumn")}</span
                  >
                </th>
              {/if}
              {#if hasRowDecorator}
                <th
                  scope="col"
                  rowspan={headerRowSpan}
                  class:bx--table-column-decorator={true}
                  class:bx--table-column--pinned-start={startPinned}
                  style={pins?.leading[DECORATOR]}
                >
                  <span class:bx--visually-hidden={true}
                    >{rowDecoratorDescription}</span
                  >
                </th>
              {/if}
              {#if expandable || groupsCollapse}
                <th
                  scope="col"
                  rowspan={headerRowSpan}
                  id="{id}-expand"
                  class:bx--table-expand={true}
                  class:bx--table-column--pinned-start={startPinned}
                  style={pins?.leading[EXPAND]}
                  data-previous-value={(
                    batchExpansion
                      ? expanded
                      : groupsCollapse && !allGroupsCollapsed
                  )
                    ? "collapsed"
                    : undefined}
                >
                  {#if batchExpansion}
                    <button
                      type="button"
                      class:bx--table-expand__button={true}
                      aria-label={translateWithId(
                        expanded ? "collapseAll" : "expandAll",
                      )}
                      aria-expanded={expanded}
                      aria-controls={expandableRowIds
                        .map((rid) => `${id}-expandable-row-${idToken(rid)}`)
                        .join(" ")}
                      on:click={() => {
                        expanded = !expanded;
                        if (expanded) {
                          const next = new Set(expandedRowIds);
                          for (const rid of expandableRowIds) next.add(rid);
                          expandedRowIds = [...next];
                        } else {
                          const scope = new Set(expandableRowIds);
                          expandedRowIds = expandedRowIds.filter(
                            (rid) => !scope.has(rid),
                          );
                        }

                        dispatch("click:header--expand", { expanded });
                      }}
                    >
                      <slot
                        name="expandIcon"
                        {expanded}
                        row={undefined}
                        props={expandIconProps}
                      >
                        <ChevronRight {...expandIconProps} />
                      </slot>
                    </button>
                  {:else if groupsCollapse}
                    <button
                      type="button"
                      class:bx--table-expand__button={true}
                      aria-label={translateWithId(
                        allGroupsCollapsed
                          ? "expandAllGroups"
                          : "collapseAllGroups",
                      )}
                      aria-expanded={!allGroupsCollapsed}
                      on:click={toggleAllGroups}
                    >
                      <ChevronRight {...expandIconProps} />
                    </button>
                  {:else}
                    <span class:bx--visually-hidden={true}
                      >{translateWithId("expandColumn")}</span
                    >
                  {/if}
                </th>
              {/if}
              {#if isSelectionEnabled && (radio || !batchSelection)}
                <th
                  scope="col"
                  rowspan={headerRowSpan}
                  class:bx--table-column-checkbox={true}
                  class:bx--table-column-radio={radio}
                  class:bx--table-column--pinned-start={startPinned}
                  style={pins?.leading[SELECTION]}
                >
                  <span class:bx--visually-hidden={true}
                    >{translateWithId("selectRow")}</span
                  >
                </th>
              {/if}
              {#if batchSelection && !radio}
                <th
                  scope="col"
                  rowspan={headerRowSpan}
                  class:bx--table-column-checkbox={true}
                  class:bx--table-column--pinned-start={startPinned}
                  style={pins?.leading[SELECTION]}
                >
                  <InlineCheckbox
                    id="{id}-select-all"
                    aria-label={translateWithId("selectAll")}
                    name="{id}-select-all"
                    value="all"
                    checked={selectAll}
                    {indeterminate}
                    aria-disabled={selectionLocked ? "true" : undefined}
                    on:click={(event) => {
                      if (selectionLocked) event.preventDefault();
                    }}
                    on:change={(event) => {
                      dispatch("click:header--select", {
                        indeterminate,
                        selected:
                          !indeterminate &&
                          /** @type {HTMLInputElement} */ (event.target)
                            .checked,
                      });

                      if (indeterminate) {
                        /** @type {HTMLInputElement} */ (event.target).checked =
                          false;
                      }

                      if (
                        /** @type {HTMLInputElement} */ (event.target).checked
                      ) {
                        const next = new Set(selectedRowIds);
                        for (const id of selectableRowIds) next.add(id);
                        selectedRowIds = [...next];
                      } else {
                        const scope = new Set(selectableRowIds);
                        selectedRowIds = selectedRowIds.filter(
                          (id) => !scope.has(id),
                        );
                      }
                    }}
                  />
                </th>
              {/if}
            {/if}
            {#each headerRow.cells as { key, header, group, startsGroup } (key)}
              {#if group}
                {@const pin = pinOfHeading(pins, group.headers)}
                <th
                  class={pin?.class}
                  style={pin?.style}
                  scope="colgroup"
                  id={group.id}
                  colspan={group.headers.length}
                  class:bx--table-header-group={true}
                  class:bx--table-header--group-start={startsGroup}
                >
                  <div class:bx--table-header-group__label={true}>
                    <slot
                      name="headerGroup"
                      group={group.text}
                      headers={group.headers}>{group.text}</slot
                    >
                  </div>
                </th>
              {:else if header.empty}
                {#if header.columnMenu}
                  <th
                    scope="col"
                    rowspan={headerRow.rowSpan}
                    data-header="{id}-{idToken(header.key)}"
                    class={pins?.columns[header.key]?.class}
                    class:bx--table-column-menu={true}
                    class:bx--table-header--group-start={startsGroup}
                    style={joinStyles(
                      headerStyle(header),
                      pins?.columns[header.key]?.style,
                    )}
                    >{#if header.value}<span class:bx--visually-hidden={true}
                        >{header.value}</span
                      >{/if}</th
                  >
                {:else}
                  <th
                    scope="col"
                    rowspan={headerRow.rowSpan}
                    data-header="{id}-{idToken(header.key)}"
                    class={pins?.columns[header.key]?.class}
                    class:bx--table-column-edit={header.key === EDIT}
                    class:bx--table-header--group-start={startsGroup}
                    style={joinStyles(
                      headerStyle(header),
                      pins?.columns[header.key]?.style,
                    )}
                  >
                    <div class:bx--table-header-label={true}>
                      {#if header.value}<span class:bx--visually-hidden={true}
                          >{header.value}</span
                        >{/if}
                    </div>
                  </th>
                {/if}
              {:else}
                {#if $$slots.headerDecorator}
                  <TableHeader
                    rowspan={headerRow.rowSpan}
                    id="{id}-{idToken(header.key)}"
                    class={joinClasses(
                      columnClass(header, pins?.columns[header.key]),
                      startsGroup ? "bx--table-header--group-start" : undefined,
                    )}
                    style={joinStyles(
                      headerStyle(header),
                      pins?.columns[header.key]?.style,
                    )}
                    sortable={isHeaderSortable(header)}
                    sortDirection={sortKey === header.key
                      ? sortDirection
                      : "none"}
                    active={sortKey === header.key}
                    resize={resizeOf(header)}
                    {...tableHeaderTranslateWithId
                      ? { translateWithId: tableHeaderTranslateWithId }
                      : {}}
                    menu={Boolean($$slots.headerMenu)}
                    on:click={(event) => handleHeaderClick(event, header)}
                  >
                    <slot name="cellHeader" {header}
                      >{#if isResizable(header, resizable)}<span
                          class:bx--table-resize__name={true}
                          >{header.value}</span
                        >{:else}{header.value}{/if}</slot
                    >
                    <slot name="headerMenu" slot="menu" {header} />
                    <svelte:fragment slot="decorator">
                      <slot name="headerDecorator" {header} />
                    </svelte:fragment>
                  </TableHeader>
                {:else}
                  <TableHeader
                    rowspan={headerRow.rowSpan}
                    id="{id}-{idToken(header.key)}"
                    class={joinClasses(
                      columnClass(header, pins?.columns[header.key]),
                      startsGroup ? "bx--table-header--group-start" : undefined,
                    )}
                    style={joinStyles(
                      headerStyle(header),
                      pins?.columns[header.key]?.style,
                    )}
                    sortable={isHeaderSortable(header)}
                    sortDirection={sortKey === header.key
                      ? sortDirection
                      : "none"}
                    active={sortKey === header.key}
                    resize={resizeOf(header)}
                    {...tableHeaderTranslateWithId
                      ? { translateWithId: tableHeaderTranslateWithId }
                      : {}}
                    menu={Boolean($$slots.headerMenu)}
                    on:click={(event) => handleHeaderClick(event, header)}
                  >
                    <slot name="cellHeader" {header}
                      >{#if isResizable(header, resizable)}<span
                          class:bx--table-resize__name={true}
                          >{header.value}</span
                        >{:else}{header.value}{/if}</slot
                    >
                    <slot name="headerMenu" slot="menu" {header} />
                  </TableHeader>
                {/if}
              {/if}
            {/each}
          </TableRow>
        {/each}
        {#if $$slots.headerBelow}
          <tr class:bx--table-below={true}>
            {#each leadingNames as name (name)}
              <td
                class:bx--table-column--pinned-start={startPinned}
                style={pins?.leading[name]}
              ></td>
            {/each}
            {#each visibleHeaders as header (header.key)}
              <td
                class={columnClass(header, pins?.columns[header.key])}
                style={pins?.columns[header.key]?.style}
              >
                {#if !header.empty}
                  <slot name="headerBelow" {header} />
                {/if}
              </td>
            {/each}
          </tr>
        {/if}
      </TableHead>
      <tbody
        bind:this={tbodyRef}
        class:bx--data-table--refreshing={selectionLocked && !firstLoad}
        use:focusHandoff={{
          items: "tr[data-row]",
          subtree: false,
          enabled: !virtualData?.isVirtualized,
        }}
      >
        {#if firstLoad && $$slots.loading}
          <tr class:bx--data-table--empty-row={true}>
            <td colspan={totalColumns} class:bx--table-cell={true}>
              <div class:bx--data-table--empty={true}>
                <slot name="loading" />
              </div>
            </td>
          </tr>
        {:else if firstLoad}
          {#each Array.from({ length: skeletonCount }, (_, i) => i) as item (item)}
            <tr aria-hidden="true" class:bx--data-table--skeleton-row={true}>
              {#each Array.from({ length: totalColumns - visibleHeaders.length }, (_, i) => i) as item (item)}
                <td
                  class:bx--table-cell={true}
                  class:bx--table-column--pinned-start={startPinned}
                  style={pins && startPinned
                    ? pins.leading[pins.start[item]]
                    : undefined}
                ></td>
              {/each}
              {#each visibleHeaders as header (header.key)}
                <td
                  class={columnClass(header, pins?.columns[header.key])}
                  style={pins?.columns[header.key]?.style}
                  class:bx--table-cell={true}
                >
                  {#if !header.empty}<span></span>{/if}
                </td>
              {/each}
            </tr>
          {/each}
        {/if}
        {#if emptyRowShown}
          <tr class:bx--data-table--empty-row={true}>
            <td colspan={totalColumns} class:bx--table-cell={true}>
              <div bind:this={emptyRef} class:bx--data-table--empty={true}>
                {#if emptyKind === "noResults"}
                  <slot name="noResults">{noResultsText}</slot>
                {:else}
                  <slot name="empty">{emptyText}</slot>
                {/if}
              </div>
            </td>
          </tr>
        {/if}
        {#if virtualData?.isVirtualized}
          <!-- Spacer row for offset -->
          {#if virtualData.startIndex > 0}
            <tr style:height="{virtualData.offsetY}px">
              <td colspan={totalColumns} class:bx--table-cell={true}></td>
            </tr>
          {/if}

          <!-- Visible rows -->
          {#each rowIdsToRender as rowId, index (rowId)}
            {@const row = lookUpRow(rowId, rowById, retiredRowById)}
            {@const actualIndex =
              virtualData.startIndex +
              index -
              (draggedSide === "above" ? 1 : 0)}
            {@const isOutside = draggedSide !== null && rowId === draggedRowId}
            {#if row instanceof RowGroup}
              <DataTableGroupRow
                group={row}
                headers={visibleHeaders}
                headerIds={cellHeaderIds}
                totals={groupTotals.get(row.id)}
                collapsible={groupsCollapse}
                collapsed={groupsCollapse && collapsedGroupsSet.has(row.name)}
                reorderable={hasHandleColumn}
                {hasRowDecorator}
                {pins}
                hasExpandColumn={expandable || groupsCollapse}
                hasSelectionColumn={isSelectionEnabled}
                {selectionLocked}
                selectLabel={translateWithId("selectAll")}
                selectableCount={radio ? 0 : selectableIdsIn(row).length}
                selectedCount={selectableIdsIn(row).filter((rowId) =>
                  selectedRowIdsSet.has(rowId),
                ).length}
                on:toggle={() => toggleGroup(row)}
                on:select={({ detail }) => selectGroup(row, detail.selected)}
              >
                <svelte:fragment slot="heading">
                  <slot name="groupHeading" group={row.name} rows={row.rows}
                    ><bdi>{row.name || translateWithId("noGroup")}</bdi>
                    <span class:bx--table-row-group__count={true}
                      >{row.rows.length}</span
                    ></slot
                  >
                </svelte:fragment>
                <svelte:fragment slot="cell" let:header let:value>
                  <slot
                    name="groupCell"
                    {header}
                    {value}
                    group={row.name}
                    rows={row.rows}
                    >{#if value !== undefined}
                      {#if header.kind === "number"}
                        {@const text = displayColumnValue(
                          header,
                          value,
                          locale,
                        )}
                        <bdi
                          dir={numberDirection(
                            {
                              value,
                              display: header.display,
                            },
                            locale,
                          )}
                          >{#if hasUnevenDigits(text)}<DataTableDigits
                              {text}
                            />{:else}{text}{/if}</bdi
                        >
                      {:else}
                        <bdi
                          >{header.display ? header.display(value) : value}</bdi
                        >
                      {/if}
                    {/if}</slot
                  >
                </svelte:fragment>
              </DataTableGroupRow>
            {:else}
              {@const rowIndex = rowIndexById?.get(rowId) ?? actualIndex}
              {@const isSelected = selectedRowIdsSet.has(row.id)}
              {@const isExpanded = expandedRowIdsSet.has(row.id)}
              {@const isHighlighted = highlightedRowIdsSet.has(row.id)}
              {@const rowClassValue =
                typeof rowClass === "function"
                  ? rowClass({
                      row,
                      rowIndex,
                      selected: isSelected,
                      expanded: isExpanded,
                    })
                  : rowClass}
              <tr
                data-row={row.id}
                data-parent-row={expandable ? true : undefined}
                hidden={isOutside ? true : undefined}
                data-zebra-even={zebraVisibleEvenIds?.has(row.id)
                  ? ""
                  : undefined}
                class="{isSelected
                  ? 'bx--data-table--selected'
                  : ''} {isExpanded ? 'bx--expandable-row' : ''} {expandable
                  ? 'bx--parent-row'
                  : ''} {expandable && parentRowId === row.id
                  ? 'bx--expandable-row--hover'
                  : ''} {isHighlighted
                  ? 'bx--data-table--highlighted-row'
                  : ''} {expandable && isSelectionEnabled
                  ? 'bx--expandable-row--with-selection'
                  : ''} {$rowAILabelStates.get(row.id) === 'active'
                  ? 'bx--data-table--ai-label-row'
                  : ''} {rowClassValue ?? ''}"
                on:click={(event) => {
                  // forgo "click", "click:row" events if target
                  // resembles an overflow menu, a checkbox, or radio button
                  if (shouldIgnoreRowClick(event.target)) {
                    return;
                  }
                  dispatch("click", { row });
                  dispatch("click:row", {
                    row,
                    target: event.target,
                    currentTarget: event.currentTarget,
                  });
                }}
                on:mouseenter={() => {
                  dispatch("mouseenter:row", row);
                }}
                on:mouseleave={() => {
                  dispatch("mouseleave:row", row);
                }}
              >
                {#if reorderable}
                  <td
                    class:bx--table-cell={true}
                    class:bx--table-reorder={true}
                    class:bx--table-expand={groupsShareHandles}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[groupsShareHandles ? EXPAND : REORDER]}
                  >
                    <button
                      type="button"
                      class:bx--table-reorder__button={true}
                      class:bx--table-reorder__button--sorted={sortDecides}
                      aria-label={translateWithId("reorderRow", {
                        name: rowName(row),
                      })}
                      aria-haspopup="menu"
                      aria-expanded="false"
                    >
                      <Draggable />
                    </button>
                  </td>
                {/if}
                {#if hasRowDecorator}
                  <td
                    class="bx--table-column-decorator"
                    class:bx--table-cell={true}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[DECORATOR]}
                  >
                    <Decorator
                      class="bx--table-column-decorator__inner"
                      state={rowAILabelState(row.id)}
                      labelAlign="start"
                    >
                      <slot name="rowDecorator" {row} />
                    </Decorator>
                  </td>
                {/if}
                {#if expandable}
                  <td
                    class="bx--table-expand"
                    class:bx--table-cell={true}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[EXPAND]}
                    headers="{id}-expand"
                    data-previous-value={!nonExpandableRowIdsSet.has(row.id) &&
                    expandedRowIdsSet.has(row.id)
                      ? "collapsed"
                      : undefined}
                  >
                    {#if !nonExpandableRowIdsSet.has(row.id)}
                      <button
                        type="button"
                        class:bx--table-expand__button={true}
                        aria-controls="{id}-expandable-row-{idToken(row.id)}"
                        aria-label={expandedRowIdsSet.has(row.id)
                          ? translateWithId("collapseRow")
                          : translateWithId("expandRow")}
                        aria-expanded={expandedRowIdsSet.has(row.id)}
                        on:click|stopPropagation={() => {
                          const rowExpanded = expandedRowIdsSet.has(row.id);

                          expandedRowIds = rowExpanded
                            ? expandedRowIds.filter((id) => id !== row.id)
                            : [...expandedRowIds, row.id];

                          dispatch("click:row--expand", {
                            row,
                            expanded: !rowExpanded,
                          });
                        }}
                      >
                        <slot
                          name="expandIcon"
                          expanded={expandedRowIdsSet.has(row.id)}
                          {row}
                          props={expandIconProps}
                        >
                          <ChevronRight {...expandIconProps} />
                        </slot>
                      </button>
                    {/if}
                  </td>
                {/if}
                {#if groupsCollapse && !expandable && !groupsShareHandles}
                  <td
                    class:bx--table-expand={true}
                    class:bx--table-cell={true}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[EXPAND]}
                  ></td>
                {/if}
                {#if isSelectionEnabled}
                  <td
                    class:bx--table-cell={true}
                    class:bx--table-column-checkbox={true}
                    class:bx--table-column-radio={radio}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[SELECTION]}
                    on:click={(event) => handleRadioColumnClick(row, event)}
                  >
                    {#if !nonSelectableRowIdsSet.has(row.id)}
                      {@const inputId = `${id}-${row.id}`}
                      {#if radio}
                        <div class:bx--radio-button-wrapper={true}>
                          <input
                            type="radio"
                            class:bx--radio-button={true}
                            id={inputId}
                            name={selectionName}
                            form={inputForm}
                            checked={selectedRowIdsSet.has(row.id)}
                            value={row.id}
                            aria-disabled={selectionLocked ? "true" : undefined}
                            on:click={(event) => {
                              if (selectionLocked) event.preventDefault();
                            }}
                            on:change={() => {
                              selectedRowIds = [row.id];
                              dispatch("click:row--select", {
                                row,
                                selected: true,
                              });
                            }}
                          />
                          <label
                            class:bx--radio-button__label={true}
                            for={inputId}
                          >
                            <span class:bx--radio-button__appearance={true}
                            ></span>
                            <span
                              class:bx--radio-button__label-text={true}
                              class:bx--visually-hidden={true}
                              >{translateWithId("selectRow")}</span
                            >
                          </label>
                        </div>
                      {:else}
                        <div class:bx--checkbox--inline={true}>
                          <input
                            type="checkbox"
                            id={inputId}
                            name={selectionName}
                            form={inputForm}
                            aria-label={translateWithId("selectRow")}
                            value={row.id}
                            checked={selectedRowIdsSet.has(row.id)}
                            aria-checked={selectedRowIdsSet.has(row.id)}
                            aria-disabled={selectionLocked ? "true" : undefined}
                            class:bx--checkbox={true}
                            on:click={(event) => {
                              if (selectionLocked) {
                                event.preventDefault();
                                return;
                              }
                              const checked = /** @type {HTMLInputElement} */ (
                                event.target
                              ).checked;
                              const usedRange =
                                event.shiftKey &&
                                rangeAnchorRowId !== null &&
                                selectRowRange(actualIndex, checked);

                              if (!usedRange) {
                                const next = new Set(selectedRowIds);
                                if (checked) {
                                  next.add(row.id);
                                } else {
                                  next.delete(row.id);
                                }
                                selectedRowIds = [...next];
                              }

                              rangeAnchorRowId = row.id;
                              dispatch("click:row--select", {
                                row,
                                selected: checked,
                              });
                            }}
                          />
                          <!-- svelte-ignore a11y-click-events-have-key-events -->
                          <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
                          <label
                            for={inputId}
                            class:bx--checkbox-label={true}
                            on:click={(event) =>
                              forwardShiftClick(
                                event,
                                /** @type {HTMLInputElement} */ (
                                  event.currentTarget.previousElementSibling
                                ),
                              )}
                          ></label>
                        </div>
                      {/if}
                    {/if}
                  </td>
                {/if}
                {#if rowHeader !== undefined}
                  <DataTableRowCells
                    {id}
                    {rowHeader}
                    cells={tableCellsByRowId[row.id]}
                    aiLabelColumns={$aiLabelColumns}
                    {pins}
                    getClass={cellClassOf(cellClass, pins, {
                      row,
                      rowIndex,
                      selected: isSelected,
                      expanded: isExpanded,
                    })}
                    let:cell
                    let:cellIndex
                    on:select={({ detail }) =>
                      clickCell(detail.event, row, detail.cell)}
                  >
                    <slot
                      name="cell"
                      {row}
                      {cell}
                      text={cellText(cell, row, locale)}
                      {rowIndex}
                      {cellIndex}
                      rowSelected={isSelected}
                      rowExpanded={isExpanded}
                    >
                      {#if cell.kind === "number"}
                        {@const text = numberText(cell, row, locale)}
                        <bdi dir={numberDirection(cell, locale)}
                          >{#if hasUnevenDigits(text)}<DataTableDigits
                              {text}
                            />{:else}{text}{/if}</bdi
                        >
                      {:else}
                        <bdi
                          >{cell.display
                            ? cell.display(cell.value, row)
                            : cell.value}</bdi
                        >
                      {/if}
                    </slot>
                  </DataTableRowCells>
                {:else}
                  {#each tableCellsByRowId[row.id] as cell, j (cell.key)}
                    {@const cellClassValue = resolveCellClass(cellClass, {
                      row,
                      cell,
                      rowIndex,
                      cellIndex: j,
                      selected: isSelected,
                      expanded: isExpanded,
                    })}
                    {@const cellClasses = joinClasses(
                      columnClass(cell, pins?.columns[cell.key]),
                      cellClassValue,
                    )}
                    <td
                      class={cellClasses}
                      style={pins?.columns[cell.key]?.style}
                      class:bx--table-cell={true}
                      class:bx--table-column-menu={cell.empty &&
                        cell.columnMenu}
                      class:bx--table-cell--column-ai-label={$aiLabelColumns.has(
                        `${id}-${idToken(cell.key)}`,
                      )}
                      headers={cell.empty ? undefined : cellHeaderIds[cell.key]}
                      on:click={(event) => clickCell(event, row, cell)}
                    >
                      <slot
                        name="cell"
                        {row}
                        {cell}
                        text={cellText(cell, row, locale)}
                        {rowIndex}
                        cellIndex={j}
                        rowSelected={isSelected}
                        rowExpanded={isExpanded}
                      >
                        {#if cell.kind === "number"}
                          {@const text = numberText(cell, row, locale)}
                          <bdi dir={numberDirection(cell, locale)}
                            >{#if hasUnevenDigits(text)}<DataTableDigits
                                {text}
                              />{:else}{text}{/if}</bdi
                          >
                        {:else}
                          <bdi
                            >{cell.display
                              ? cell.display(cell.value, row)
                              : cell.value}</bdi
                          >
                        {/if}
                      </slot>
                    </td>
                  {/each}
                {/if}
              </tr>

              {#if expandable}
                <tr
                  id="{id}-expandable-row-{idToken(row.id)}"
                  data-child-row
                  hidden={isOutside ? true : undefined}
                  class:bx--expandable-row={true}
                  on:mouseenter={() => {
                    if (nonExpandableRowIdsSet.has(row.id)) return;
                    parentRowId = row.id;
                  }}
                  on:mouseleave={() => {
                    if (nonExpandableRowIdsSet.has(row.id)) return;
                    parentRowId = null;
                  }}
                >
                  {#if expandedRowIdsSet.has(row.id) && !nonExpandableRowIdsSet.has(row.id)}
                    <td
                      colspan={totalColumns}
                      class:bx--table-cell={true}
                      style:max-width={hasPriorities ? "0" : undefined}
                    >
                      <div class:bx--child-row-inner-container={true}>
                        {#if droppedHeaders.length > 0}
                          <DataTableDroppedCells
                            headers={droppedHeaders}
                            cells={droppedCells(
                              row,
                              droppedHeaders,
                              refreshCount,
                            )}
                            offset={visibleHeaders.length}
                            let:cell
                            let:cellIndex
                          >
                            <slot
                              name="cell"
                              {row}
                              {cell}
                              text={cellText(cell, row, locale)}
                              {rowIndex}
                              {cellIndex}
                              rowSelected={selectedRowIdsSet.has(row.id)}
                              rowExpanded={true}
                            >
                              {#if cell.kind === "number"}
                                {@const text = numberText(cell, row, locale)}
                                <bdi dir={numberDirection(cell, locale)}
                                  >{#if hasUnevenDigits(text)}<DataTableDigits
                                      {text}
                                    />{:else}{text}{/if}</bdi
                                >
                              {:else}
                                <bdi
                                  >{cell.display
                                    ? cell.display(cell.value, row)
                                    : cell.value}</bdi
                                >
                              {/if}
                            </slot>
                          </DataTableDroppedCells>
                        {/if}<slot
                          name="expandedRow"
                          {row}
                          rowSelected={selectedRowIdsSet.has(row.id)}
                        />
                      </div>
                    </td>
                  {/if}
                </tr>
              {/if}
            {/if}
          {/each}

          <!-- Spacer row for remaining height -->
          {#if virtualConfig && virtualData.endIndex < rowsToVirtualize.length}
            {@const remainingHeight =
              virtualData.totalHeight -
              virtualData.endIndex * virtualConfig.itemHeight}
            <tr style:height="{remainingHeight}px">
              <td colspan={totalColumns} class:bx--table-cell={true}></td>
            </tr>
          {/if}
        {:else}
          <!-- Non-virtualized: render all rows normally -->
          {#each rowIdsToRender as rowId, index (rowId)}
            {@const savedRow = lookUpRow(rowId, rowById, retiredRowById)}
            {@const row = withChanges(savedRow, changes?.[rowId])}
            {#if row instanceof RowGroup}
              <DataTableGroupRow
                group={row}
                headers={visibleHeaders}
                headerIds={cellHeaderIds}
                totals={groupTotals.get(row.id)}
                collapsible={groupsCollapse}
                collapsed={groupsCollapse && collapsedGroupsSet.has(row.name)}
                reorderable={hasHandleColumn}
                {hasRowDecorator}
                {pins}
                hasExpandColumn={expandable || groupsCollapse}
                hasSelectionColumn={isSelectionEnabled}
                {selectionLocked}
                selectLabel={translateWithId("selectAll")}
                selectableCount={radio ? 0 : selectableIdsIn(row).length}
                selectedCount={selectableIdsIn(row).filter((rowId) =>
                  selectedRowIdsSet.has(rowId),
                ).length}
                on:toggle={() => toggleGroup(row)}
                on:select={({ detail }) => selectGroup(row, detail.selected)}
              >
                <svelte:fragment slot="heading">
                  <slot name="groupHeading" group={row.name} rows={row.rows}
                    ><bdi>{row.name || translateWithId("noGroup")}</bdi>
                    <span class:bx--table-row-group__count={true}
                      >{row.rows.length}</span
                    ></slot
                  >
                </svelte:fragment>
                <svelte:fragment slot="cell" let:header let:value>
                  <slot
                    name="groupCell"
                    {header}
                    {value}
                    group={row.name}
                    rows={row.rows}
                    >{#if value !== undefined}
                      {#if header.kind === "number"}
                        {@const text = displayColumnValue(
                          header,
                          value,
                          locale,
                        )}
                        <bdi
                          dir={numberDirection(
                            {
                              value,
                              display: header.display,
                            },
                            locale,
                          )}
                          >{#if hasUnevenDigits(text)}<DataTableDigits
                              {text}
                            />{:else}{text}{/if}</bdi
                        >
                      {:else}
                        <bdi
                          >{header.display ? header.display(value) : value}</bdi
                        >
                      {/if}
                    {/if}</slot
                  >
                </svelte:fragment>
              </DataTableGroupRow>
            {:else}
              {@const rowIndex = rowIndexById?.get(rowId) ?? index}
              {@const isSelected = selectedRowIdsSet.has(row.id)}
              {@const isExpanded = expandedRowIdsSet.has(row.id)}
              {@const isExpandable = !nonExpandableRowIdsSet.has(row.id)}
              {@const isSelectable = !nonSelectableRowIdsSet.has(row.id)}
              {@const isHighlighted = highlightedRowIdsSet.has(row.id)}
              {@const isEditing =
                hasEditing &&
                canOpenRows &&
                editingRowId === row.id &&
                !nonEditableRowIdsSet.has(row.id)}
              {@const rowMessages = hasEditing
                ? rowMessagesOf(
                    row,
                    changes,
                    validateRow,
                    isEditing,
                    editChecked,
                  )
                : null}
              {@const messageId = `${id}-${idToken(row.id)}-message`}
              {@const hasMessageRow =
                rowMessages !== null &&
                !(expandable && isExpanded && isExpandable)}
              {@const rowClassValue =
                typeof rowClass === "function"
                  ? rowClass({
                      row,
                      rowIndex,
                      selected: isSelected,
                      expanded: isExpanded,
                    })
                  : rowClass}
              <tr
                data-row={row.id}
                data-parent-row={expandable ? true : undefined}
                hidden={hideMode && !matchedRowIdsSet.has(row.id)
                  ? true
                  : undefined}
                data-zebra-even={zebraVisibleEvenIds?.has(row.id)
                  ? ""
                  : undefined}
                class="{isSelected
                  ? 'bx--data-table--selected'
                  : ''} {isExpanded ? 'bx--expandable-row' : ''} {expandable
                  ? 'bx--parent-row'
                  : ''} {expandable && parentRowId === row.id
                  ? 'bx--expandable-row--hover'
                  : ''} {isHighlighted
                  ? 'bx--data-table--highlighted-row'
                  : ''} {expandable && isSelectionEnabled
                  ? 'bx--expandable-row--with-selection'
                  : ''} {$rowAILabelStates.get(row.id) === 'active'
                  ? 'bx--data-table--ai-label-row'
                  : ''} {hasMessageRow
                  ? 'bx--table-row--with-message'
                  : ''} {rowClassValue ?? ''}"
                on:click={(event) => {
                  // forgo "click", "click:row" events if target
                  // resembles an overflow menu, a checkbox, or radio button
                  if (
                    shouldIgnoreRowClick(event.target) ||
                    inEditField(event.target)
                  ) {
                    return;
                  }
                  dispatch("click", { row });
                  dispatch("click:row", {
                    row,
                    target: event.target,
                    currentTarget: event.currentTarget,
                  });
                }}
                on:mouseenter={() => {
                  dispatch("mouseenter:row", row);
                }}
                on:mouseleave={() => {
                  dispatch("mouseleave:row", row);
                }}
              >
                {#if reorderable}
                  <td
                    class:bx--table-cell={true}
                    class:bx--table-reorder={true}
                    class:bx--table-expand={groupsShareHandles}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[groupsShareHandles ? EXPAND : REORDER]}
                  >
                    <button
                      type="button"
                      class:bx--table-reorder__button={true}
                      class:bx--table-reorder__button--sorted={sortDecides}
                      aria-label={translateWithId("reorderRow", {
                        name: rowName(row),
                      })}
                      aria-haspopup="menu"
                      aria-expanded="false"
                    >
                      <Draggable />
                    </button>
                  </td>
                {/if}
                {#if hasRowDecorator}
                  <td
                    class="bx--table-column-decorator"
                    class:bx--table-cell={true}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[DECORATOR]}
                  >
                    <Decorator
                      class="bx--table-column-decorator__inner"
                      state={rowAILabelState(row.id)}
                      labelAlign="start"
                    >
                      <slot name="rowDecorator" {row} />
                    </Decorator>
                  </td>
                {/if}
                {#if expandable}
                  <td
                    class="bx--table-expand"
                    class:bx--table-cell={true}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[EXPAND]}
                    headers="{id}-expand"
                    data-previous-value={isExpandable && isExpanded
                      ? "collapsed"
                      : undefined}
                  >
                    {#if isExpandable}
                      <button
                        type="button"
                        class:bx--table-expand__button={true}
                        aria-controls="{id}-expandable-row-{idToken(row.id)}"
                        aria-label={isExpanded
                          ? translateWithId("collapseRow")
                          : translateWithId("expandRow")}
                        aria-expanded={isExpanded}
                        on:click|stopPropagation={() => {
                          const next = new Set(expandedRowIds);
                          if (isExpanded) next.delete(row.id);
                          else next.add(row.id);
                          expandedRowIds = [...next];

                          dispatch("click:row--expand", {
                            row,
                            expanded: !isExpanded,
                          });
                        }}
                      >
                        <slot
                          name="expandIcon"
                          expanded={isExpanded}
                          {row}
                          props={expandIconProps}
                        >
                          <ChevronRight {...expandIconProps} />
                        </slot>
                      </button>
                    {/if}
                  </td>
                {/if}
                {#if groupsCollapse && !expandable && !groupsShareHandles}
                  <td
                    class:bx--table-expand={true}
                    class:bx--table-cell={true}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[EXPAND]}
                  ></td>
                {/if}
                {#if isSelectionEnabled}
                  <td
                    class:bx--table-cell={true}
                    class:bx--table-column-checkbox={true}
                    class:bx--table-column-radio={radio}
                    class:bx--table-column--pinned-start={startPinned}
                    style={pins?.leading[SELECTION]}
                    on:click={(event) => handleRadioColumnClick(row, event)}
                  >
                    {#if isSelectable}
                      {@const inputId = `${id}-${row.id}`}
                      {#if radio}
                        <div class:bx--radio-button-wrapper={true}>
                          <input
                            type="radio"
                            class:bx--radio-button={true}
                            id={inputId}
                            name={selectionName}
                            form={inputForm}
                            checked={isSelected}
                            value={row.id}
                            aria-disabled={selectionLocked ? "true" : undefined}
                            on:click={(event) => {
                              if (selectionLocked) event.preventDefault();
                            }}
                            on:change={() => {
                              selectedRowIds = [row.id];
                              dispatch("click:row--select", {
                                row,
                                selected: true,
                              });
                            }}
                          />
                          <label
                            class:bx--radio-button__label={true}
                            for={inputId}
                          >
                            <span class:bx--radio-button__appearance={true}
                            ></span>
                            <span
                              class:bx--radio-button__label-text={true}
                              class:bx--visually-hidden={true}
                              >{translateWithId("selectRow")}</span
                            >
                          </label>
                        </div>
                      {:else}
                        <div class:bx--checkbox--inline={true}>
                          <input
                            type="checkbox"
                            id={inputId}
                            name={selectionName}
                            form={inputForm}
                            aria-label={translateWithId("selectRow")}
                            value={row.id}
                            checked={isSelected}
                            aria-checked={isSelected}
                            aria-disabled={selectionLocked ? "true" : undefined}
                            class:bx--checkbox={true}
                            on:click={(event) => {
                              if (selectionLocked) {
                                event.preventDefault();
                                return;
                              }
                              const checked = /** @type {HTMLInputElement} */ (
                                event.target
                              ).checked;
                              const usedRange =
                                event.shiftKey &&
                                rangeAnchorRowId !== null &&
                                selectRowRange(index, checked);

                              if (!usedRange) {
                                const next = new Set(selectedRowIds);
                                if (checked) {
                                  next.add(row.id);
                                } else {
                                  next.delete(row.id);
                                }
                                selectedRowIds = [...next];
                              }

                              rangeAnchorRowId = row.id;
                              dispatch("click:row--select", {
                                row,
                                selected: checked,
                              });
                            }}
                          />
                          <!-- svelte-ignore a11y-click-events-have-key-events -->
                          <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
                          <label
                            for={inputId}
                            class:bx--checkbox-label={true}
                            on:click={(event) =>
                              forwardShiftClick(
                                event,
                                /** @type {HTMLInputElement} */ (
                                  event.currentTarget.previousElementSibling
                                ),
                              )}
                          ></label>
                        </div>
                      {/if}
                    {/if}
                  </td>
                {/if}
                {#if hasEditing}
                  <DataTableEditCells
                    {id}
                    {rowHeader}
                    cells={tableCellsByRowId[row.id]}
                    headerIds={cellHeaderIds}
                    actionsKey={EDIT}
                    editable={!nonEditableRowIdsSet.has(row.id)}
                    open={isEditing}
                    changes={changes?.[row.id]}
                    changedText={(cell) => changedText(cell, savedRow)}
                    aiLabelColumns={$aiLabelColumns}
                    {pins}
                    getClass={cellClassOf(cellClass, pins, {
                      row,
                      rowIndex,
                      selected: isSelected,
                      expanded: isExpanded,
                    })}
                    let:cell
                    let:cellIndex
                    on:select={({ detail }) =>
                      clickCell(detail.event, row, detail.cell)}
                  >
                    <slot
                      name="cell"
                      {row}
                      {cell}
                      text={cellText(cell, row, locale)}
                      {rowIndex}
                      {cellIndex}
                      rowSelected={isSelected}
                      rowExpanded={isExpanded}
                    >
                      {#if cell.kind === "number"}
                        {@const text = numberText(cell, row, locale)}
                        <bdi dir={numberDirection(cell, locale)}
                          >{#if hasUnevenDigits(text)}<DataTableDigits
                              {text}
                            />{:else}{text}{/if}</bdi
                        >
                      {:else}
                        <bdi
                          >{cell.display
                            ? cell.display(cell.value, row)
                            : cell.value}</bdi
                        >
                      {/if}
                    </slot>
                    <svelte:fragment slot="field" let:cell>
                      {@const labelText = `${rowName(savedRow)}, ${headerNameOf(cell.key)}`}
                      {@const invalid = Boolean(
                        rowMessages?.errors?.[cell.key],
                      )}
                      {@const describedBy =
                        invalid || rowMessages?.warnings?.[cell.key]
                          ? messageId
                          : undefined}
                      {#if cell.editable === true}
                        <slot
                          name="editCell"
                          {row}
                          {cell}
                          size={fieldSize}
                          {labelText}
                          {invalid}
                          {describedBy}
                          set={setterOf(row.id, cell.key)}
                        />
                      {:else}
                        <svelte:component
                          this={$lazyDataTableEditField}
                          kind={cell.editable}
                          value={cell.value}
                          {locale}
                          format={cell.kind === "number"
                            ? { useGrouping: "always", ...cell.format }
                            : undefined}
                          size={fieldSize}
                          {labelText}
                          {invalid}
                          {describedBy}
                          on:set={({ detail }) =>
                            editRef?.set(row.id, cell.key, detail)}
                        />
                      {/if}
                    </svelte:fragment>
                    <svelte:fragment slot="actions">
                      {#if !nonEditableRowIdsSet.has(row.id)}
                        <DataTableEditButtons
                          open={isEditing}
                          changed={changes?.[row.id] !== undefined}
                          size={buttonSize}
                          text={(textId) =>
                            translateWithId(textId, {
                              name: rowName(savedRow),
                            })}
                          on:open={() => editRef?.open(row.id)}
                          on:keep={() => editRef?.keep()}
                          on:cancel={() => editRef?.cancel()}
                          on:undo={() => editRef?.undo(row.id)}
                        />
                      {/if}
                    </svelte:fragment>
                  </DataTableEditCells>
                {:else if rowHeader !== undefined}
                  <DataTableRowCells
                    {id}
                    {rowHeader}
                    cells={tableCellsByRowId[row.id]}
                    aiLabelColumns={$aiLabelColumns}
                    {pins}
                    getClass={cellClassOf(cellClass, pins, {
                      row,
                      rowIndex,
                      selected: isSelected,
                      expanded: isExpanded,
                    })}
                    let:cell
                    let:cellIndex
                    on:select={({ detail }) =>
                      clickCell(detail.event, row, detail.cell)}
                  >
                    <slot
                      name="cell"
                      {row}
                      {cell}
                      text={cellText(cell, row, locale)}
                      {rowIndex}
                      {cellIndex}
                      rowSelected={isSelected}
                      rowExpanded={isExpanded}
                    >
                      {#if cell.kind === "number"}
                        {@const text = numberText(cell, row, locale)}
                        <bdi dir={numberDirection(cell, locale)}
                          >{#if hasUnevenDigits(text)}<DataTableDigits
                              {text}
                            />{:else}{text}{/if}</bdi
                        >
                      {:else}
                        <bdi
                          >{cell.display
                            ? cell.display(cell.value, row)
                            : cell.value}</bdi
                        >
                      {/if}
                    </slot>
                  </DataTableRowCells>
                {:else}
                  {#each tableCellsByRowId[row.id] as cell, j (cell.key)}
                    {@const cellClassValue = resolveCellClass(cellClass, {
                      row,
                      cell,
                      rowIndex,
                      cellIndex: j,
                      selected: isSelected,
                      expanded: isExpanded,
                    })}
                    {@const cellClasses = joinClasses(
                      columnClass(cell, pins?.columns[cell.key]),
                      cellClassValue,
                    )}
                    <td
                      class={cellClasses}
                      style={pins?.columns[cell.key]?.style}
                      class:bx--table-cell={true}
                      class:bx--table-column-menu={cell.empty &&
                        cell.columnMenu}
                      class:bx--table-cell--column-ai-label={$aiLabelColumns.has(
                        `${id}-${idToken(cell.key)}`,
                      )}
                      headers={cell.empty ? undefined : cellHeaderIds[cell.key]}
                      on:click={(event) => clickCell(event, row, cell)}
                    >
                      <slot
                        name="cell"
                        {row}
                        {cell}
                        text={cellText(cell, row, locale)}
                        {rowIndex}
                        cellIndex={j}
                        rowSelected={isSelected}
                        rowExpanded={isExpanded}
                      >
                        {#if cell.kind === "number"}
                          {@const text = numberText(cell, row, locale)}
                          <bdi dir={numberDirection(cell, locale)}
                            >{#if hasUnevenDigits(text)}<DataTableDigits
                                {text}
                              />{:else}{text}{/if}</bdi
                          >
                        {:else}
                          <bdi
                            >{cell.display
                              ? cell.display(cell.value, row)
                              : cell.value}</bdi
                          >
                        {/if}
                      </slot>
                    </td>
                  {/each}
                {/if}
              </tr>

              {#if expandable}
                <tr
                  id="{id}-expandable-row-{idToken(row.id)}"
                  data-child-row
                  hidden={hideMode && !matchedRowIdsSet.has(row.id)
                    ? true
                    : undefined}
                  class:bx--expandable-row={true}
                  on:mouseenter={() => {
                    if (!isExpandable) return;
                    parentRowId = row.id;
                  }}
                  on:mouseleave={() => {
                    if (!isExpandable) return;
                    parentRowId = null;
                  }}
                >
                  {#if isExpanded && isExpandable}
                    <td
                      colspan={totalColumns}
                      class:bx--table-cell={true}
                      style:max-width={hasPriorities ? "0" : undefined}
                    >
                      <div class:bx--child-row-inner-container={true}>
                        {#if rowMessages}
                          <DataTableRowMessage
                            id={messageId}
                            messages={rowMessages}
                            editing={isEditing}
                          />
                        {/if}{#if droppedHeaders.length > 0}
                          <DataTableDroppedCells
                            headers={droppedHeaders}
                            cells={droppedCells(
                              row,
                              droppedHeaders,
                              refreshCount,
                            )}
                            offset={visibleHeaders.length}
                            let:cell
                            let:cellIndex
                          >
                            <slot
                              name="cell"
                              {row}
                              {cell}
                              text={cellText(cell, row, locale)}
                              {rowIndex}
                              {cellIndex}
                              rowSelected={isSelected}
                              rowExpanded={true}
                            >
                              {#if cell.kind === "number"}
                                {@const text = numberText(cell, row, locale)}
                                <bdi dir={numberDirection(cell, locale)}
                                  >{#if hasUnevenDigits(text)}<DataTableDigits
                                      {text}
                                    />{:else}{text}{/if}</bdi
                                >
                              {:else}
                                <bdi
                                  >{cell.display
                                    ? cell.display(cell.value, row)
                                    : cell.value}</bdi
                                >
                              {/if}
                            </slot>
                          </DataTableDroppedCells>
                        {/if}<slot
                          name="expandedRow"
                          {row}
                          rowSelected={isSelected}
                        />
                      </div>
                    </td>
                  {/if}
                </tr>
              {/if}
              {#if hasMessageRow}
                {@const before = messageOffset(
                  rowMessages,
                  visibleHeaders,
                  leadingColumns,
                  pins,
                )}
                <tr
                  hidden={hideMode && !matchedRowIdsSet.has(row.id)
                    ? true
                    : undefined}
                  data-zebra-even={zebraVisibleEvenIds?.has(row.id)
                    ? ""
                    : undefined}
                  class:bx--table-row-message={true}
                  class:bx--data-table--selected={isSelected}
                >
                  {#if before > 0}
                    <td colspan={before} class:bx--table-cell={true}></td>
                  {/if}
                  <td
                    colspan={totalColumns - before}
                    class:bx--table-cell={true}
                  >
                    <DataTableRowMessage
                      id={messageId}
                      messages={rowMessages}
                      editing={isEditing}
                    />
                  </td>
                </tr>
              {/if}
            {/if}
          {/each}
        {/if}
      </tbody>
      {#if $$slots.footerCell}
        <TableFoot>
          <TableRow>
            {#if hasHandleColumn}
              <td
                aria-hidden="true"
                class:bx--table-cell={true}
                class:bx--table-reorder={true}
                class:bx--table-column--pinned-start={startPinned}
                style={pins?.leading[REORDER]}
              ></td>
            {/if}
            {#if hasRowDecorator}
              <td
                aria-hidden="true"
                class:bx--table-cell={true}
                class:bx--table-column-decorator={true}
                class:bx--table-column--pinned-start={startPinned}
                style={pins?.leading[DECORATOR]}
              ></td>
            {/if}
            {#if expandable || groupsCollapse}
              <td
                aria-hidden="true"
                class:bx--table-cell={true}
                class:bx--table-expand={true}
                class:bx--table-column--pinned-start={startPinned}
                style={pins?.leading[EXPAND]}
              ></td>
            {/if}
            {#if isSelectionEnabled}
              <td
                aria-hidden="true"
                class:bx--table-cell={true}
                class:bx--table-column-checkbox={true}
                class:bx--table-column-radio={radio}
                class:bx--table-column--pinned-start={startPinned}
                style={pins?.leading[SELECTION]}
              ></td>
            {/if}
            {#each visibleHeaders as header, index (header.key)}
              <td
                class={columnClass(header, pins?.columns[header.key])}
                style={pins?.columns[header.key]?.style}
                class:bx--table-cell={true}
              >
                {#if header.key !== EDIT}
                  <slot name="footerCell" {header} {index} />
                {/if}
              </td>
            {/each}
          </TableRow>
        </TableFoot>
      {/if}
    </Table>
  </div>
  {#if hasResizable && $lazyDataTableResize}
    <svelte:component
      this={$lazyDataTableResize}
      root={scrollContainerRef}
      {id}
      headers={visibleHeaders}
      bind:this={resizeRef}
      bind:live={liveWidths}
      on:resize={({ detail }) =>
        // A hidden column keeps its width.
        resize({ ...detail, widths: { ...columnWidths, ...detail.widths } })}
    />
  {/if}
  {#if hasEditing && $lazyDataTableEdit}
    <svelte:component
      this={$lazyDataTableEdit}
      tbody={tbodyRef}
      {rows}
      {validateRow}
      lockedIds={nonEditableRowIdsSet}
      bind:this={editRef}
      bind:changes
      bind:editingRowId
      bind:checked={editChecked}
    />
  {/if}
  {#if reorderable && $lazyDataTableReorder}
    <svelte:component
      this={$lazyDataTableReorder}
      tbody={tbodyRef}
      {rows}
      peersOf={reorderPeers}
      displayedIds={displayedRowIds}
      selectedIds={selectedRowIds}
      sorted={sortDecides}
      virtual={virtualData?.isVirtualized && virtualConfig
        ? { rows: rowsToVirtualize, itemHeight: virtualConfig.itemHeight }
        : null}
      nameOf={rowName}
      text={translateWithId}
      bind:draggedId={draggedRowId}
      on:move={({ detail }) => dispatch("row:move", detail)}
      on:clearSort={clearSort}
    />
  {/if}
  <span role="status" aria-live="polite" class:bx--visually-hidden={true}
    >{statusText}</span
  >
</TableContainer>
