<script>
  /**
   * @slot {{ row: DataGridRow; rowIndex: number; column: DataGridColumn; columnIndex: number; value: any; }} cell
   * @slot {{ column: DataGridColumn; columnIndex: number; }} cellHeader
   * @slot {{}} empty
   * @restProps {div}
   */

  /**
   * Fires after `activeCell` changes.
   * @event active-cell:change
   * @type {{ activeCell: DataGridCell | null }}
   */

  /**
   * Fires after `selection` changes.
   * @event selection:change
   * @type {{ selection: DataGridRange | null }}
   */

  /**
   * Fires when people type in cells, paste, cut or clear them, with every
   * cell that would change. The grid writes the values to `changes` when it
   * is set. Without it, pass the detail to `applyDataGridChange` and reassign
   * `rows`. Call `preventDefault()` to refuse the change. `refused` counts the cells that
   * aren't editable or can't take their text.
   * @event change
   * @type {{ type: "type" | "paste" | "cut" | "clear"; changes: ReadonlyArray<import("./data-grid-utils.js").DataGridChange>; refused: number }}
   */

  /**
   * Fires when people sort by a column. The grid doesn't reorder `rows`:
   * sort them in the handler. Call `preventDefault()` to leave `sortKey` and
   * `sortDirection` as they are.
   * @event sort
   * @type {{ key: string; direction: "ascending" | "descending" } | { key: null; direction: "none" }}
   */

  /**
   * Fires when rows in view, or one screen away, aren't in `rows`. Once for
   * each range.
   * @event rows:request
   * @type {{ startRow: number; endRow: number }}
   */

  /**
   * Fires when people make a column wider or narrower, before `columnWidths`
   * changes. Call `preventDefault()` to keep the old widths. `widths` has the
   * width of every column.
   * @event resize
   * @type {{ key: string; width: number; widths: Record<string, number> }}
   */

  /**
   * @typedef {Record<string, any>} DataGridRow
   */

  /**
   * @typedef {object} DataGridColumn
   * @property {string} key - The row property the column shows.
   * @property {string} [title] - The column header text. Defaults to `key`.
   * @property {number} [width] - Width in px. Defaults to `defaultColumnWidth`.
   * @property {string} [group] - Name of the group the column is in. Neighbors with the same `group` share a heading above them.
   * @property {boolean} [columnResizable] - Override the grid's `resizable` for this column.
   * @property {boolean} [sortable] - Add a button that sorts by the column. It dispatches `sort`.
   * @property {ReadonlyArray<"sum" | "average">} [summary] - What `DataGridSummary` may show for the column's numbers. Defaults to both. A percent has an average but no sum: `["average"]`.
   * @property {boolean} [grow] - Let the column take the width the others leave, with `width` as its least. Columns that grow share it.
   * @property {"start" | "end" | "center"} [columnAlign] - Alignment of the cells. Logical, so `end` is the right edge in LTR and the left edge in RTL.
   * @property {(value: any, row: DataGridRow) => string} [format] - Text for a cell, shown and copied. Defaults to `String(value ?? "")`.
   * @property {boolean | ((row: DataGridRow) => boolean)} [editable] - Let people type in the cells, or in those of the rows it returns `true` for.
   * @property {(text: string, row: DataGridRow) => any} [parse] - Turn typed or pasted text into a value, such as a number. Return `undefined` or `NaN` for text the column can't take. Defaults to the text.
   */

  /**
   * @typedef {object} DataGridCell
   * @property {number} row - Zero-based index into `rows`.
   * @property {number} column - Zero-based index into `columns`.
   */

  /**
   * @typedef {object} DataGridRange
   * @property {number} startRow
   * @property {number} startColumn
   * @property {number} endRow - Inclusive.
   * @property {number} endColumn - Inclusive.
   */

  /**
   * The columns, in order. A column's `width` is a px number: the grid only
   * paints the columns in view, so it needs every width up front.
   * @type {ReadonlyArray<DataGridColumn>}
   */
  export let columns = [];

  /**
   * The rows. A cell shows `row[column.key]`. The grid never edits a row:
   * it dispatches `change`. With `totalRows` or `hasMore`, a row can be
   * missing, and shows as a placeholder.
   * @type {ReadonlyArray<DataGridRow | undefined>}
   */
  export let rows = [];

  /**
   * The values that people changed and the page hasn't saved, by row id and
   * column key. Set it to `{}` and bind it: the grid then writes each edit
   * there, shows it in its cell with a mark, and leaves `rows` alone. Each row
   * needs an `id`. Save the values, then set this to `{}`.
   * @type {Record<string, Record<string, any>> | undefined}
   * @bindable writable
   */
  export let changes = undefined;

  /**
   * Specify the number of rows in the whole set, when `rows` holds only some
   * of them. The scrollbar has its true length from the start.
   * @type {number | undefined}
   */
  export let totalRows = undefined;

  /**
   * Set to `true` when more rows follow the last one and their number isn't
   * known. Three placeholders follow it.
   */
  export let hasMore = false;

  /**
   * Set to `true` when missing rows didn't arrive and aren't on their way.
   * It stops the motion of the placeholders.
   */
  export let rowsFailed = false;

  /**
   * A row of totals that stays at the bottom while the body scrolls. It can't
   * be selected, copied or typed in. A column it has no value for stays blank.
   * @type {DataGridRow | undefined}
   */
  export let footerRow = undefined;

  /**
   * The cell that takes keyboard focus, and the one a paste starts from.
   * Moving it with the keyboard or pointer updates the binding. To move it
   * from code and scroll it into view, call `focusCell`.
   * @type {DataGridCell | null}
   * @bindable writable
   */
  export let activeCell = { row: 0, column: 0 };

  /**
   * The selected rectangle of cells, or `null` while only the active cell is
   * selected.
   * @type {DataGridRange | null}
   * @bindable writable
   */
  export let selection = null;

  /**
   * Set the number of rows that stay under the column headers while the body scrolls.
   */
  export let frozenRows = 0;

  /**
   * Set the number of leading columns that stay in view while the body scrolls sideways.
   * They sit after the row headers.
   */
  export let frozenColumns = 0;

  /**
   * Set to `false` to hide the row header column.
   * Each row header names its row and selects it when clicked.
   */
  export let rowHeaders = true;

  /**
   * Specify the row height. `compact` is 24px, `short` 32px, `medium` 40px,
   * `default` 48px and `tall` 64px. Rows have one fixed height so the grid
   * can paint only the rows in view. Also accepts Carbon v11's row heights:
   * `"xs"` (`"compact"`), `"sm"` (`"short"`), `"md"` (`"medium"`), `"lg"`
   * (`"default"`) and `"xl"` (`"tall"`).
   * @type {"compact" | "short" | "medium" | "default" | "tall" | "xs" | "sm" | "md" | "lg" | "xl"}
   */
  export let size = "short";

  /**
   * Set the tallest the grid grows before it scrolls. A number is px, a
   * string is any CSS length.
   * @type {number | string}
   */
  export let maxHeight = 400;

  /**
   * Set the width in px of a column that sets none.
   */
  export let defaultColumnWidth = 120;

  /**
   * Set to `true` to add a handle to each column header that makes the column
   * wider or narrower. A column's `columnResizable` overrides it.
   */
  export let resizable = false;

  /**
   * The widths in px by column `key`, once people have changed one. A column
   * that grows then stops. Bind it to save the widths, and set it to `{}` for
   * the columns' own widths again.
   * @type {Record<string, number>}
   */
  export let columnWidths = {};

  /**
   * Override the name of the handle that changes a column's width.
   * @type {(title: string) => string}
   */
  export let resizeHandleDescription = defaultResizeHandleDescription;

  /**
   * Set the width in px of the row header column. By default it fits the
   * largest row number.
   * @type {number | undefined}
   */
  export let rowHeaderWidth = undefined;

  /** Specify the accessible name of the grid. */
  export let labelText = "";

  /**
   * Override the row header text.
   * @type {(rowIndex: number) => string}
   */
  export let rowHeaderText = (rowIndex) => String(rowIndex + 1);

  /**
   * Specify the `key` of the column the rows are sorted by.
   * @type {string | null}
   */
  export let sortKey = null;

  /**
   * Specify the direction the rows are sorted in.
   * @type {"none" | "ascending" | "descending"}
   */
  export let sortDirection = "none";

  /**
   * Override the name of the button that sorts by a column.
   * @type {(title: string) => string}
   */
  export let sortButtonDescription = defaultSortButtonDescription;

  /**
   * Override the text announced after `sortKey` or `sortDirection` changes.
   * For `"none"`, `column` is the one that was sorted before.
   * @type {(column: DataGridColumn, direction: "none" | "ascending" | "descending") => string}
   */
  export let sortStatusText = defaultSortStatusText;

  /**
   * Specify the visually hidden name of the corner cell, which selects
   * every cell.
   */
  export let selectAllDescription = "Select all";

  /**
   * Override the text announced when the selection changes.
   * @type {(rows: number, columns: number) => string}
   */
  export let selectionDescription = defaultSelectionDescription;

  /**
   * Override the text announced after a copy.
   * @type {(rows: number, columns: number) => string}
   */
  export let copyDescription = defaultCopyDescription;

  /**
   * Override the text announced after a paste.
   * @type {(rows: number, columns: number) => string}
   */
  export let pasteDescription = defaultPasteDescription;

  /**
   * Specify the text announced, and shown on hover, when a column can't take
   * the text typed in a cell. The cell stays open until it can.
   */
  export let invalidText = "This value can't be used here";

  /**
   * Override the text read after a value in `changes`. It gets the text of
   * the saved value, which is empty for an empty one.
   * @type {(text: string) => string}
   */
  export let changedDescription = defaultChangedDescription;

  /** Specify the text read for a cell whose row is still loading */
  export let loadingText = "Loading";

  /** Specify the text read for a cell whose row didn't load */
  export let failedDescription = "Not loaded";

  /**
   * Specify the text announced when a copy, a cut, a paste or a clear covers
   * rows that haven't loaded. It then does nothing.
   */
  export let missingDescription =
    "Some of these rows haven't loaded yet. Nothing was changed or copied.";

  /**
   * Override the text announced after a paste that left cells as they were.
   * @type {(cells: number) => string}
   */
  export let refusedDescription = defaultRefusedDescription;

  /**
   * Specify the text shown when there are no rows. Say why, and what to do
   * next, or use the `empty` slot.
   */
  export let emptyText = "No rows";

  /**
   * Specify the accessible name of an empty cell. An empty cell shows an
   * em dash, and a screen reader reads this text.
   */
  export let emptyCellDescription = "None";

  /**
   * Bring a cell into view, out from under the frozen rows and columns,
   * and give it focus.
   * @param {number} row
   * @param {number} column
   * @returns {void}
   */
  export function focusCell(row, column) {
    if (!rowCount || !columnCount) return;
    const cell = clampCell({ row, column });
    selection = null;
    activeCell = cell;
    reveal(cell);
    focusActiveCell();
  }

  import { createEventDispatcher, onMount, tick } from "svelte";
  import { columnBounds, fittedWidth } from "../DataTable/column-widths.js";
  import { createStatusAnnouncer } from "../ListBox/menu-status.js";
  import BuiltinArrowUp from "../icons/ArrowUp.svelte";
  import BuiltinArrowsVertical from "../icons/ArrowsVertical.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { toCssString } from "../utils/css-string.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import {
    getLayoutDirection,
    inlineKey,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { pointerDrag } from "../utils/pointer-drag.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { normalizeDataGridSize } from "../utils/size-aliases.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import { isTruncated } from "../utils/truncation.js";
  import {
    buildColumnLayout,
    extendRange,
    getCellAtPoint,
    getChanges,
    getColumnGroups,
    getColumnWindow,
    getFarCorner,
    getPasteRange,
    getRevealScroll,
    getRowWindow,
    isCellEditable,
    isChanged,
    isNumberCut,
    missingRange,
    moveCell,
    normalizeRange,
    parseCell,
    parseTsv,
    rangesEqual,
    rowHeightForSize,
    scaleScroll,
    toHtmlTable,
    toTsv,
    withUnsaved,
    withWidths,
    writeChanges,
  } from "./data-grid-utils.js";

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();
  const {
    ArrowUp = BuiltinArrowUp,
    ArrowsVertical = BuiltinArrowsVertical,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  const ROW_OVERSCAN = 6;
  const { min: MIN_WIDTH, max: MAX_WIDTH } = columnBounds({});
  const RESIZE_STEP = 10;
  const LARGE_RESIZE_STEP = 40;
  // A double click on a handle reads this many rows for the longest text.
  const FIT_ROWS = 10_000;
  // Firefox lays out nothing past 17.9 million px, Chrome and Safari 33.5.
  const MAX_PANE_HEIGHT = 15_000_000;
  const SCROLL_IDLE_MS = 150;
  // After the last row, when `hasMore`.
  const PLACEHOLDER_ROWS = 3;
  const COLUMN_OVERSCAN = 2;
  const FALLBACK_VIEWPORT_WIDTH = 1024;
  // The padding of a cell at each side, and its border.
  const CELL_EDGES = 33;
  // 24px, 4 of them in the cell's padding, and 4 to the name.
  const SORT_BUTTON_WIDTH = 24;
  // How much wider IBM Plex Sans is in the weight of the totals.
  const SEMIBOLD = 1.05;
  const FALLBACK_VIEWPORT_HEIGHT = 400;
  // The controls Enter or F2 can move into, including those the grid took
  // out of the tab order.
  const selectorControl =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex], [contenteditable="true"]';

  /** @type {HTMLDivElement | null} */
  let gridRef = null;

  // Until the first measurement the window is sized from `maxHeight` and a
  // typical screen, so the server and the first client paint agree.
  let measured = false;
  let viewportWidth = FALLBACK_VIEWPORT_WIDTH;
  let viewportHeight =
    typeof maxHeight === "number" ? maxHeight : FALLBACK_VIEWPORT_HEIGHT;
  // How far the rows are scrolled. The element's own `scrollTop` is
  // `paneTop`, and differs when the rows are taller than the pane can be.
  let scrollTop = 0;
  let paneTop = 0;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let alignTimer;
  let scrollStart = 0;
  let lead = 0;
  let announcement = "";
  const announceStatus = createStatusAnnouncer((text) => (announcement = text));
  /**
   * The column whose handle is dragged.
   * @type {{ column: number; x: number; width: number } | null}
   */
  let resizing = null;
  /** @type {Record<string, number> | null} */
  let liveWidths = null;

  /**
   * The cell that is typed in, which is always the active one.
   * @type {{ row: number; column: number; record: DataGridRow | undefined; key: string; start: string; text: string; invalid: boolean } | null}
   */
  let editing = null;
  /** @type {HTMLInputElement | null} */
  let editorRef = null;

  // The rows with the values that aren't saved. `rows` has the saved ones.
  $: shownRows = changes ? withUnsaved(rows, changes) : rows;
  $: rowCount = totalRows ?? rows.length + (hasMore ? PLACEHOLDER_ROWS : 0);
  $: columnCount = columns.length;
  $: resolvedSize = normalizeDataGridSize(size);
  $: rowHeight = rowHeightForSize(resolvedSize);
  $: frozenRowCount = Math.min(Math.max(frozenRows, 0), rowCount);
  $: frozenColumnCount = Math.min(Math.max(frozenColumns, 0), columnCount);
  $: gutterWidth = rowHeaders
    ? (rowHeaderWidth ?? Math.max(48, 28 + String(rowCount).length * 9))
    : 0;
  $: layout = buildColumnLayout(
    withWidths(columns, liveWidths ?? columnWidths),
    defaultColumnWidth,
    measured ? viewportWidth - gutterWidth : 0,
  );
  $: columnOffset = rowHeaders ? 2 : 1;
  $: totalWidth = gutterWidth + layout.total;
  $: footerHeight = footerRow ? rowHeight : 0;
  $: columnGroups = getColumnGroups(columns, frozenColumnCount);
  $: headerRows = columnGroups.length > 0 ? 2 : 1;
  $: headerHeight = rowHeight * headerRows;
  // With no rows, one row holds the empty state.
  $: totalHeight =
    headerHeight + rowHeight * Math.max(rowCount, 1) + footerHeight;
  $: paneHeight = Math.min(totalHeight, MAX_PANE_HEIGHT);
  $: scaled = paneHeight < totalHeight;
  $: rowShift = scaled ? paneTop - scrollTop : 0;
  $: if (measured) followHeight(totalHeight - viewportHeight);
  $: editable = columns.some((column) => column.editable);
  $: maxHeightStyle =
    typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight;

  $: rowWindow = getRowWindow({
    rowCount,
    rowHeight,
    frozenRows: frozenRowCount,
    scrollTop,
    viewportHeight,
    overscan: ROW_OVERSCAN,
    headerHeight,
    lead,
  });
  $: rowStart = rowWindow.start;
  $: rowEnd = rowWindow.end;
  $: columnWindow = getColumnWindow({
    offsets: layout.offsets,
    frozenColumns: frozenColumnCount,
    gutterWidth,
    scrollStart,
    viewportWidth,
    overscan: COLUMN_OVERSCAN,
  });
  $: columnStart = columnWindow.start;
  $: columnEnd = columnWindow.end;

  // The active cell stays mounted wherever it is. It is the one tab stop and
  // holds DOM focus, and a cell scrolled out of the window would otherwise be
  // removed and take both with it.
  $: activeRow = activeCell ? activeCell.row : -1;
  $: activeColumn = activeCell ? activeCell.column : -1;

  // What is typed stays with its row and column when those move, and goes when
  // they do.
  $: if (
    editing &&
    (rows[editing.row] !== editing.record ||
      columns[editing.column]?.key !== editing.key)
  ) {
    const place = placeOfEdit(editing);
    if (place) activeCell = place;
    editing = place && { ...editing, ...place, record: rows[place.row] };
    keepFocus();
  }

  /**
   * The active cell from before the rows or columns were gone.
   * @type {DataGridCell | null}
   */
  let lastPlace = null;
  $: if (activeCell && rowCount > 0 && columnCount > 0) {
    if (activeCell.row >= rowCount || activeCell.column >= columnCount) {
      activeCell = clampCell(activeCell);
      keepFocus();
    }
  } else if (activeCell && (rowCount === 0 || columnCount === 0)) {
    lastPlace = activeCell;
    activeCell = null;
    keepFocus();
  } else if (!activeCell && rowCount > 0 && columnCount > 0) {
    activeCell = clampCell(lastPlace ?? { row: 0, column: 0 });
    lastPlace = null;
    keepFocus();
  }

  $: rowIndices = paintedIndices(
    frozenRowCount,
    rowStart,
    rowEnd,
    activeRow,
    rowCount,
    [-1],
  );
  $: columnIndices = paintedIndices(
    frozenColumnCount,
    columnStart,
    columnEnd,
    activeColumn,
    columnCount,
    [],
  );

  // Ask for the missing rows in view, and one screen more on each side.
  let requested = "";
  $: if (measured) {
    const range = missingRange(rows, {
      rowCount,
      frozenRows: frozenRowCount,
      top: Math.floor(scrollTop / rowHeight),
      screen: Math.ceil(viewportHeight / rowHeight),
    });
    // An answer that leaves rows missing makes it a new range.
    const key = range ? `${range.startRow}-${range.endRow}-${rows.length}` : "";
    if (key !== requested) {
      requested = key;
      if (range) dispatch("rows:request", range);
    }
  }

  // People can go to a row before it loads. Read the value when it does.
  let awaitingRow = false;
  $: {
    const missing = activeRow >= 0 && activeRow < rowCount && !rows[activeRow];
    if (awaitingRow && !missing && rows[activeRow] && columns[activeColumn]) {
      announceStatus(cellText(shownRows[activeRow], columns[activeColumn]));
    }
    awaitingRow = missing;
  }

  $: paintedGroups = columnGroups.filter(
    ({ start, end }) =>
      start < frozenColumnCount ||
      (start < columnEnd && end >= columnStart) ||
      (activeColumn >= start && activeColumn <= end),
  );

  // A selection that is out of range after `rows` or `columns` shrinks.
  $: if (
    selection &&
    (selection.endRow >= rowCount || selection.endColumn >= columnCount)
  ) {
    selection = null;
  }

  // A start past the end selects nothing, which spares each cell a null check.
  $: selectionStartRow = selection ? selection.startRow : 1;
  $: selectionEndRow = selection ? selection.endRow : 0;
  $: selectionStartColumn = selection ? selection.startColumn : 1;
  $: selectionEndColumn = selection ? selection.endColumn : 0;

  // Report each change of a bindable value once, whoever made it. A new
  // object with the same cells is not a change.
  let reportedActiveCell = activeCell;
  let reportedSelection = selection;
  $: if (
    activeCell?.row !== reportedActiveCell?.row ||
    activeCell?.column !== reportedActiveCell?.column
  ) {
    reportedActiveCell = activeCell;
    dispatch("active-cell:change", { activeCell });
  }
  // A cell moved to from code closes the one being typed in.
  $: if (
    editing &&
    (editing.row !== activeRow || editing.column !== activeColumn)
  ) {
    editing = null;
  }
  let reportedSortKey = sortKey;
  let reportedSortDirection = sortDirection;
  $: if (
    sortKey !== reportedSortKey ||
    sortDirection !== reportedSortDirection
  ) {
    const key = sortDirection === "none" ? reportedSortKey : sortKey;
    const column = columns.find((column) => column.key === key);
    reportedSortKey = sortKey;
    reportedSortDirection = sortDirection;
    if (column) {
      announceStatus(sortStatusText(column, sortDirection));
    }
  }
  $: if (!rangesEqual(selection, reportedSelection)) {
    reportedSelection = selection;
    dispatch("selection:change", { selection });
  }

  /** @param {string} title */
  function defaultResizeHandleDescription(title) {
    return `Resize ${title}`;
  }

  /** @param {string} title */
  function defaultSortButtonDescription(title) {
    return `Sort by ${title}`;
  }

  /**
   * @param {DataGridColumn} column
   * @param {"none" | "ascending" | "descending"} direction
   */
  function defaultSortStatusText(column, direction) {
    return direction === "none"
      ? "Not sorted"
      : `Sorted by ${column.title ?? column.key}, ${direction}`;
  }

  /**
   * @param {number} rows
   * @param {number} columns
   */
  function defaultSelectionDescription(rows, columns) {
    return `${rows} ${rows === 1 ? "row" : "rows"} by ${columns} ${columns === 1 ? "column" : "columns"} selected`;
  }

  /**
   * @param {number} rows
   * @param {number} columns
   */
  function defaultCopyDescription(rows, columns) {
    return `Copied ${rows} ${rows === 1 ? "row" : "rows"} by ${columns} ${columns === 1 ? "column" : "columns"}`;
  }

  /**
   * @param {number} rows
   * @param {number} columns
   */
  function defaultPasteDescription(rows, columns) {
    return `Pasted ${rows} ${rows === 1 ? "row" : "rows"} by ${columns} ${columns === 1 ? "column" : "columns"}`;
  }

  /** @param {string} text */
  function defaultChangedDescription(text) {
    return `Changed, was ${text || "empty"}`;
  }

  /** @param {number} cells */
  function defaultRefusedDescription(cells) {
    return `${cells} ${cells === 1 ? "cell" : "cells"} not changed`;
  }

  /**
   * Indexes to paint, in order: the frozen ones, the window, and the active
   * index when it is in neither.
   * @param {number} frozen
   * @param {number} start
   * @param {number} end
   * @param {number} active
   * @param {number} count
   * @param {number[]} lead
   * @returns {number[]}
   */
  function paintedIndices(frozen, start, end, active, count, lead) {
    const indices = [...lead];
    for (let i = 0; i < frozen; i++) indices.push(i);
    const retained =
      active >= frozen && active < count && (active < start || active >= end);
    if (retained && active < start) indices.push(active);
    for (let i = start; i < end; i++) indices.push(i);
    if (retained && active >= end) indices.push(active);
    return indices;
  }

  /**
   * @param {DataGridCell} cell
   * @returns {DataGridCell}
   */
  function clampCell(cell) {
    return {
      row: Math.min(Math.max(cell.row, 0), Math.max(rowCount - 1, 0)),
      column: Math.min(Math.max(cell.column, 0), Math.max(columnCount - 1, 0)),
    };
  }

  /**
   * @param {DataGridRow | undefined} row
   * @param {DataGridColumn} column
   * @returns {string}
   */
  function cellText(row, column) {
    if (!row) return "";
    const value = row[column.key];
    return column.format ? column.format(value, row) : String(value ?? "");
  }

  /**
   * Whether a range covers rows that haven't loaded.
   * @param {DataGridRange} range
   */
  function coversMissing({ startRow, endRow }) {
    for (let row = startRow; row <= endRow; row++) {
      if (!rows[row]) return true;
    }
    return false;
  }

  /** @param {DataGridRange} range */
  function matrixOf(range) {
    /** @type {string[][]} */
    const matrix = [];
    for (let r = range.startRow; r <= range.endRow; r++) {
      /** @type {string[]} */
      const line = [];
      for (let c = range.startColumn; c <= range.endColumn; c++) {
        line.push(cellText(shownRows[r], columns[c]));
      }
      matrix.push(line);
    }
    return matrix;
  }

  /** @param {DataGridRange} range */
  function announceSelection(range) {
    announceStatus(
      selectionDescription(
        range.endRow - range.startRow + 1,
        range.endColumn - range.startColumn + 1,
      ),
    );
  }

  /**
   * Select a rectangle. One cell is not a selection: it is the active cell.
   * @param {DataGridRange | null} range
   */
  function select(range) {
    const single =
      range &&
      range.startRow === range.endRow &&
      range.startColumn === range.endColumn;
    const next = !range || single ? null : range;
    if (rangesEqual(next, selection)) return;
    selection = next;
    if (next) announceSelection(next);
  }

  /**
   * Whether the grid is laid out right to left, read when a key or pointer
   * arrives because nothing reports a `dir` change.
   */
  function rtl() {
    return resolveLayoutDirection($layoutDirection, gridRef) === "rtl";
  }

  /** @param {number} top */
  function clampTop(top) {
    return Math.min(Math.max(Math.round(top), 0), totalHeight - viewportHeight);
  }

  // The scroll event that updates `scrollTop` comes a frame after a move.
  function getScrollTop() {
    return scaled ? scrollTop : (gridRef?.scrollTop ?? 0);
  }

  /** @param {number} top */
  function setScrollTop(top) {
    if (!gridRef) return;
    if (!scaled) {
      gridRef.scrollTop = top;
      return;
    }
    scrollTop = clampTop(top);
    alignPane();
  }

  /**
   * Put the scrollbar where the rows are. Wheel steps move both by the same
   * distance, which is too far for the shorter pane.
   */
  function alignPane() {
    if (!gridRef || !scaled) return;
    gridRef.scrollTop = scaleScroll(
      scrollTop,
      totalHeight - viewportHeight,
      paneHeight - viewportHeight,
    );
    paneTop = gridRef.scrollTop;
  }

  let wasScaled = false;
  /**
   * The browser reports no scroll when the pane stays where it is.
   * @param {number} end - How far the rows can scroll
   */
  async function followHeight(end) {
    if (!scaled && !wasScaled) return;
    wasScaled = scaled;
    await tick();
    if (!gridRef) return;
    if (!scaled) {
      paneTop = gridRef.scrollTop;
      scrollTop = paneTop;
    } else if (scrollTop > end) {
      setScrollTop(end);
    } else {
      alignWhenIdle();
    }
  }

  // Moving the scrollbar during a scroll would end its momentum.
  function alignWhenIdle() {
    clearTimeout(alignTimer);
    alignTimer = setTimeout(alignPane, SCROLL_IDLE_MS);
  }

  /** @param {{ scrollStart: number; scrollTop: number }} next */
  function scrollTo(next) {
    if (!gridRef) return;
    setScrollTop(next.scrollTop);
    gridRef.scrollLeft = rtl() ? -next.scrollStart : next.scrollStart;
    // Window now, not when the scroll event arrives, so the target is painted.
    scrollTop = next.scrollTop;
    scrollStart = next.scrollStart;
  }

  /**
   * @param {DataGridCell} cell
   * @param {DataGridCell} [from] - Where a move started. A frozen cell it moved to along an axis brings that axis back to the start.
   */
  function reveal(cell, from) {
    if (!gridRef) return;
    scrollTo(
      getRevealScroll({
        cell,
        offsets: layout.offsets,
        rowCount,
        rowHeight,
        frozenRows: frozenRowCount,
        frozenColumns: frozenColumnCount,
        gutterWidth,
        scrollStart: Math.abs(gridRef.scrollLeft),
        scrollTop: getScrollTop(),
        viewportWidth,
        viewportHeight: viewportHeight - footerHeight,
        headerHeight,
        resetRow: !!from && from.row !== cell.row,
        resetColumn: !!from && from.column !== cell.column,
      }),
    );
  }

  /** Before an update that removes the focused cell. */
  async function keepFocus() {
    if (!gridRef?.contains(document.activeElement)) return;
    await tick();
    if (gridRef?.contains(document.activeElement)) return;
    if (editorRef) editorRef.focus({ preventScroll: true });
    else focusActiveCell();
  }

  async function focusActiveCell() {
    await tick();
    if (!gridRef) return;
    // With no rows, the one cell says so.
    const cell = gridRef.querySelector(
      activeCell
        ? `[role="gridcell"][data-row="${activeCell.row}"][data-column="${activeCell.column}"]`
        : '[role="gridcell"]',
    );
    if (cell instanceof HTMLElement && cell !== document.activeElement) {
      // The browser would scroll to a cell hidden under a frozen area, so
      // `reveal` has already placed it.
      cell.focus({ preventScroll: true });
    }
  }

  /** @param {DataGridColumn} column */
  function sortBy({ key }) {
    if (!commit()) return;
    const current = key === sortKey ? sortDirection : "none";
    /** @type {{ key: string; direction: "ascending" | "descending" } | { key: null; direction: "none" }} */
    const next =
      current === "descending"
        ? { key: null, direction: "none" }
        : {
            key,
            direction: current === "none" ? "ascending" : "descending",
          };
    if (!dispatch("sort", next, { cancelable: true })) return;
    sortKey = next.key;
    sortDirection = next.direction;
  }

  /**
   * @param {DataGridColumn} column
   * @param {boolean} resizable
   */
  function isResizable(column, resizable) {
    return column.columnResizable ?? resizable;
  }

  /**
   * Every column's width, with one changed.
   * @param {number} column
   * @param {number} width
   */
  function widthsWith(column, width) {
    /** @type {Record<string, number>} */
    const widths = {};
    for (const [index, { key }] of columns.entries()) {
      widths[key] =
        index === column
          ? Math.min(Math.max(Math.round(width), MIN_WIDTH), MAX_WIDTH)
          : layout.widths[index];
    }
    return widths;
  }

  /**
   * @param {number} column
   * @param {Record<string, number>} widths
   */
  function resizeColumn(column, widths) {
    const { key } = columns[column];
    const detail = { key, width: widths[key], widths };
    if (dispatch("resize", detail, { cancelable: true })) columnWidths = widths;
  }

  /**
   * Fit a column to its name and its longest text.
   * @param {number} column
   */
  function fitColumn(column) {
    const definition = columns[column];
    /** @param {string} text */
    const measure = (text) => {
      let width = 0;
      for (const char of text) width += charWidth?.(char) ?? 0;
      return width;
    };
    // The name is set in a heavier weight than the characters measured.
    const header = gridRef?.querySelector(
      `.bx--data-grid__header--column[aria-colindex="${column + columnOffset}"]`,
    );
    const name =
      header?.querySelector(".bx--data-grid__text")?.scrollWidth ?? 0;
    let content = name + (definition.sortable ? SORT_BUTTON_WIDTH : 0);
    const first = Math.max(0, Math.min(rowStart, rows.length - FIT_ROWS));
    for (const row of shownRows.slice(first, first + FIT_ROWS)) {
      if (row) content = Math.max(content, measure(cellText(row, definition)));
    }
    if (footerRow?.[definition.key] !== undefined) {
      const total = measure(cellText(footerRow, definition));
      content = Math.max(content, total * SEMIBOLD);
    }
    // Two px for kerning, which the characters alone don't have.
    const width = fittedWidth({}, content + CELL_EDGES + 2);
    resizeColumn(column, widthsWith(column, width));
  }

  /**
   * @param {KeyboardEvent} event
   * @param {number} column
   */
  function handleResizeKeydown(event, column) {
    const { key } = event;
    if (key === "ArrowDown" || key === "Escape") {
      returnToCell(event, column);
      return;
    }
    if (hasModifierKey(event)) return;
    if (key === "Enter") {
      event.preventDefault();
      fitColumn(column);
      return;
    }
    const step = event.shiftKey ? LARGE_RESIZE_STEP : RESIZE_STEP;
    const now = layout.widths[column];
    /** @type {Record<string, number>} */
    const widths = {
      ArrowLeft: now - step,
      ArrowRight: now + step,
      Home: MIN_WIDTH,
      End: MAX_WIDTH,
    };
    const width = widths[inlineKey(key, $layoutDirection, gridRef)];
    if (width === undefined) return;
    event.preventDefault();
    resizeColumn(column, widthsWith(column, width));
  }

  // On the document, since the press on a handle moves no focus here. First
  // in line, so that a dialog around the grid stays open.
  /** @param {KeyboardEvent} event */
  function handleDragKeydown(event) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    endResize();
  }

  function endResize() {
    document.removeEventListener("keydown", handleDragKeydown, true);
    resizing = null;
    liveWidths = null;
  }

  /**
   * From a control in a column's header back to the first row, or to the
   * cell that says there are none.
   * @param {KeyboardEvent} event
   * @param {number} column
   */
  function returnToCell(event, column) {
    event.preventDefault();
    if (rowCount === 0) {
      const empty = gridRef?.querySelector('[role="gridcell"]');
      if (empty instanceof HTMLElement) empty.focus({ preventScroll: true });
      return;
    }
    const next = { row: 0, column };
    reveal(next, activeCell ?? undefined);
    activeCell = next;
    focusActiveCell();
  }

  /**
   * Move to a control in a column's header, which is out of the tab order.
   * @param {number} column
   * @param {"sort" | "resize"} control
   */
  async function focusHeaderControl(column, control) {
    const next = { row: 0, column };
    reveal(next, activeCell ?? undefined);
    if (rowCount > 0) activeCell = next;
    await tick();
    const node = gridRef?.querySelector(`[data-${control}="${column}"]`);
    if (node instanceof HTMLElement) node.focus({ preventScroll: true });
  }

  /**
   * @param {KeyboardEvent} event
   * @param {number} column
   */
  function handleSortKeydown(event, column) {
    const { key } = event;
    if (key === "ArrowDown" || key === "Escape") {
      returnToCell(event, column);
      return;
    }
    if (key === "ArrowUp" && isResizable(columns[column], resizable)) {
      event.preventDefault();
      focusHeaderControl(column, "resize");
      return;
    }
    const movement = inlineKey(key, $layoutDirection, gridRef);
    if (movement !== "ArrowLeft" && movement !== "ArrowRight") return;
    event.preventDefault();
    const step = movement === "ArrowRight" ? 1 : -1;
    let next = column + step;
    while (columns[next] && !columns[next].sortable) next += step;
    if (columns[next]) focusHeaderControl(next, "sort");
  }

  function pageSize() {
    const body =
      viewportHeight - footerHeight - headerHeight - rowHeight * frozenRowCount;
    const average = columnCount
      ? layout.total / columnCount
      : defaultColumnWidth;
    const across =
      viewportWidth - gutterWidth - layout.offsets[frozenColumnCount];
    return {
      rows: Math.max(1, Math.floor(body / rowHeight)),
      columns: Math.max(1, Math.floor(across / average)),
    };
  }

  /**
   * Take the controls in painted cells out of the tab order, so the grid
   * stays one tab stop. Enter or F2 moves into a cell's control.
   */
  function removeCellTabStops() {
    if (!gridRef) return;
    for (const node of gridRef.querySelectorAll(selectorTabbable)) {
      if (
        node instanceof HTMLElement &&
        node.getAttribute("role") !== "gridcell" &&
        node.closest('[role="gridcell"]')
      ) {
        node.tabIndex = -1;
      }
    }
  }

  /**
   * Whether the page took the change.
   * @param {"type" | "paste" | "cut" | "clear"} type
   * @param {{ changes: ReadonlyArray<import("./data-grid-utils.js").DataGridChange>; refused: number }} result
   */
  function change(type, result) {
    if (result.changes.length === 0) return true;
    // A handler can reassign `rows`.
    const saved = rows;
    if (!dispatch("change", { type, ...result }, { cancelable: true })) {
      return false;
    }
    if (changes) changes = writeChanges(changes, saved, result.changes);
    return true;
  }

  /** The selection, or the active cell. */
  function currentRange() {
    return (
      selection ?? {
        startRow: activeRow,
        startColumn: activeColumn,
        endRow: activeRow,
        endColumn: activeColumn,
      }
    );
  }

  /** @param {"cut" | "clear"} type */
  function clear(type) {
    if (coversMissing(currentRange())) {
      announceStatus(missingDescription);
      return;
    }
    change(type, getChanges([[""]], currentRange(), shownRows, columns));
  }

  /**
   * Open the active cell for typing.
   * @param {string} [typed] - What to start with, in place of the value.
   */
  async function startEditing(typed) {
    if (!activeCell) return;
    const { row, column } = activeCell;
    const record = rows[row];
    const { key } = columns[column];
    const start = String(shownRows[row]?.[key] ?? "");
    const text = typed ?? start;
    editing = { row, column, record, key, start, text, invalid: false };
    select(null);
    reveal(activeCell);
    await tick();
    editorRef?.focus({ preventScroll: true });
    editorRef?.setSelectionRange(-1, -1);
  }

  /**
   * Where the row and the column of an open cell are now.
   * @param {NonNullable<typeof editing>} open
   */
  function placeOfEdit({ row, record, key, start }) {
    const column = columns.findIndex((definition) => definition.key === key);
    let at = record ? rows.indexOf(record) : -1;
    // A page that copies its rows leaves the same value in the same place.
    if (at < 0 && String(shownRows[row]?.[key] ?? "") === start) at = row;
    return at < 0 || column < 0 ? null : { row: at, column };
  }

  /** Hand the typed text to the page. `false` keeps the cell open. */
  function commit() {
    if (!editing) return true;
    const { row, column, start, text } = editing;
    const current = shownRows[row];
    if (current && text !== start) {
      const definition = columns[column];
      const { key } = definition;
      const value = parseCell(text, definition, current);
      if (value === undefined) {
        editing.invalid = true;
        announceStatus(invalidText);
        return false;
      }
      const previous = current[key];
      editing = null;
      if (!Object.is(value, previous)) {
        change("type", {
          changes: [{ row, column, key, value, previous }],
          refused: 0,
        });
      }
    }
    editing = null;
    return true;
  }

  /** @param {KeyboardEvent} event */
  function handleEditorKeydown(event) {
    const { key } = event;
    if (!activeCell || isImeComposition(event)) return;
    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      editing = null;
      focusActiveCell();
      return;
    }
    if (key !== "Enter" && key !== "Tab") return;
    event.preventDefault();
    if (!commit()) return;
    const step = event.shiftKey ? -1 : 1;
    const from = activeCell;
    activeCell = clampCell({
      row: from.row + (key === "Enter" ? step : 0),
      column: from.column + (key === "Tab" ? step : 0),
    });
    reveal(activeCell, from);
    focusActiveCell();
  }

  /** @param {Event & { currentTarget: HTMLInputElement }} event */
  function handleEditorInput(event) {
    if (!editing) return;
    editing.text = event.currentTarget.value;
    editing.invalid = false;
  }

  function handleEditorBlur() {
    // Another window took the focus. Typing goes on when it comes back.
    if (document.activeElement !== editorRef) commit();
  }

  /** @param {MouseEvent} event */
  function handleDoubleClick(event) {
    // The grid captured the pointer, so it is the event's target.
    const pressed = document.elementFromPoint(event.clientX, event.clientY);
    if (pressed instanceof HTMLElement && pressed.dataset.resize) {
      fitColumn(Number(pressed.dataset.resize));
      return;
    }
    if (
      !editing &&
      activeCell &&
      pressed?.closest('[role="gridcell"]') === document.activeElement &&
      isCellEditable(columns[activeColumn], rows[activeRow])
    ) {
      startEditing();
    }
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    const target = event.target;
    const key = event.key;
    if (!(target instanceof HTMLElement)) return;
    if (editorRef && target === editorRef) {
      handleEditorKeydown(event);
      return;
    }
    if (target.dataset.resize !== undefined) {
      handleResizeKeydown(event, Number(target.dataset.resize));
      return;
    }
    if (target.dataset.sort !== undefined) {
      handleSortKeydown(event, Number(target.dataset.sort));
      return;
    }
    const cell = target.closest('[role="gridcell"]');

    // A control inside a cell keeps its own keys. Escape hands focus back
    // to the cell, as in the APG grid pattern.
    if (target !== cell) {
      if (
        key === "Escape" &&
        !event.defaultPrevented &&
        cell instanceof HTMLElement
      ) {
        event.preventDefault();
        cell.focus({ preventScroll: true });
      }
      return;
    }

    if (key === "Enter" || key === "F2") {
      const control = target.querySelector(selectorControl);
      if (control instanceof HTMLElement) {
        event.preventDefault();
        control.focus();
      } else if (isCellEditable(columns[activeColumn], rows[activeRow])) {
        event.preventDefault();
        startEditing();
      }
      return;
    }

    // The empty state cell has no active cell to move.
    if (!activeCell) {
      const column = columns.findIndex(
        (column) => column.sortable || isResizable(column, resizable),
      );
      if (key !== "ArrowUp" || hasModifierKey(event) || column < 0) return;
      event.preventDefault();
      focusHeaderControl(column, columns[column].sortable ? "sort" : "resize");
      return;
    }
    const ctrl = event.ctrlKey || event.metaKey;

    if (editable && (key === "Delete" || key === "Backspace")) {
      event.preventDefault();
      clear("clear");
      return;
    }
    if (
      key.length === 1 &&
      key !== " " &&
      !ctrl &&
      !event.altKey &&
      isCellEditable(columns[activeColumn], rows[activeRow])
    ) {
      event.preventDefault();
      startEditing(key);
      return;
    }

    if (ctrl && key.toLowerCase() === "a") {
      event.preventDefault();
      select({
        startRow: 0,
        startColumn: 0,
        endRow: rowCount - 1,
        endColumn: columnCount - 1,
      });
      return;
    }
    if (ctrl && key === " ") {
      event.preventDefault();
      select({
        startRow: 0,
        startColumn: activeCell.column,
        endRow: rowCount - 1,
        endColumn: activeCell.column,
      });
      return;
    }
    if (event.shiftKey && !ctrl && key === " ") {
      event.preventDefault();
      select({
        startRow: activeCell.row,
        startColumn: 0,
        endRow: activeCell.row,
        endColumn: columnCount - 1,
      });
      return;
    }
    if (key === "Escape") {
      if (selection) {
        event.preventDefault();
        select(null);
      }
      return;
    }

    // Alt+Arrow is the browser's and a screen reader's.
    if (event.altKey && key.startsWith("Arrow")) return;

    const page = pageSize();
    const options = {
      rowCount,
      columnCount,
      pageRows: page.rows,
      pageColumns: page.columns,
      ctrl,
      alt: event.altKey,
    };
    const movement = inlineKey(key, $layoutDirection, gridRef);

    if (event.shiftKey) {
      const from = getFarCorner(selection, activeCell);
      const far = moveCell(movement, from, options);
      if (!far) return;
      event.preventDefault();
      select(extendRange(selection, activeCell, far));
      reveal(far, from);
      return;
    }

    if (
      movement === "ArrowUp" &&
      !ctrl &&
      activeCell.row === 0 &&
      (columns[activeColumn].sortable ||
        isResizable(columns[activeColumn], resizable))
    ) {
      event.preventDefault();
      select(null);
      focusHeaderControl(
        activeColumn,
        columns[activeColumn].sortable ? "sort" : "resize",
      );
      return;
    }

    const next = moveCell(movement, activeCell, options);
    if (!next) return;
    event.preventDefault();
    select(null);
    reveal(next, activeCell);
    activeCell = next;
    focusActiveCell();
  }

  /** @param {FocusEvent} event */
  function handleFocusin(event) {
    const cell =
      event.target instanceof Element
        ? event.target.closest('[role="gridcell"]')
        : null;
    if (!(cell instanceof HTMLElement) || cell.dataset.row === undefined)
      return;
    const row = Number(cell.dataset.row);
    const column = Number(cell.dataset.column);
    if (activeCell?.row !== row || activeCell?.column !== column) {
      activeCell = { row, column };
    }
  }

  /** @param {EventTarget | null} target */
  function isEditable(target) {
    return (
      target instanceof Element &&
      target.closest('input, textarea, select, [contenteditable="true"]') !==
        null
    );
  }

  /**
   * Whether a control in a cell takes its own press. A checkbox or a toggle
   * is pressed on its label.
   * @param {Element} target
   */
  function takesPress(target) {
    return isEditable(target) || target.closest("a, button, label") !== null;
  }

  /** @param {ClipboardEvent} event */
  function handleCopy(event) {
    if (isEditable(event.target) || !event.clipboardData || !activeCell) return;
    const range = currentRange();
    const missing = coversMissing(range);
    const matrix = missing ? [] : matrixOf(range);
    event.preventDefault();
    if (!dispatch("copy", { range, matrix, missing }, { cancelable: true })) {
      return;
    }
    if (missing) {
      announceStatus(missingDescription);
      return;
    }
    event.clipboardData.setData("text/plain", toTsv(matrix));
    event.clipboardData.setData("text/html", toHtmlTable(matrix));
    announceStatus(copyDescription(matrix.length, matrix[0]?.length ?? 0));
    if (event.type === "cut") clear("cut");
  }

  /** @param {ClipboardEvent} event */
  function handlePaste(event) {
    if (isEditable(event.target) || !event.clipboardData || !activeCell) return;
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    const matrix = parseTsv(text);
    const target = getPasteRange({
      matrix,
      selection,
      active: activeCell,
      rowCount,
      columnCount,
    });
    if (!target) return;
    if (coversMissing(target.range)) {
      announceStatus(missingDescription);
      return;
    }
    const accepted = dispatch(
      "paste",
      { matrix, text, range: target.range, truncated: target.truncated },
      { cancelable: true },
    );
    if (!accepted) return;
    const result = editable
      ? getChanges(matrix, target.range, shownRows, columns)
      : { changes: [], refused: 0 };
    if (!change("paste", result)) return;
    // As in a spreadsheet, the pasted cells end up selected.
    activeCell = {
      row: target.range.startRow,
      column: target.range.startColumn,
    };
    select(target.range);
    reveal(activeCell);
    focusActiveCell();
    const pasted = pasteDescription(
      target.range.endRow - target.range.startRow + 1,
      target.range.endColumn - target.range.startColumn + 1,
    );
    announceStatus(
      result.refused > 0
        ? `${pasted}. ${refusedDescription(result.refused)}`
        : pasted,
    );
  }

  /** @type {DOMRect | null} */
  let dragBounds = null;
  /** @type {DataGridCell | null} */
  let dragCell = null;
  let dragX = 0;
  let dragY = 0;
  let dragFrame = 0;
  let dragRtl = false;
  let tapping = false;

  /**
   * The cell under a pointer. `row` or `column` is `-1` over a header.
   * @param {number} clientX
   * @param {number} clientY
   */
  function cellAtPointer(clientX, clientY) {
    if (!gridRef || !dragBounds) return { row: -1, column: -1 };
    return getCellAtPoint({
      x: dragRtl ? dragBounds.right - clientX : clientX - dragBounds.left,
      y: clientY - dragBounds.top,
      offsets: layout.offsets,
      rowCount,
      rowHeight,
      frozenRows: frozenRowCount,
      frozenColumns: frozenColumnCount,
      gutterWidth,
      scrollStart: Math.abs(gridRef.scrollLeft),
      scrollTop: getScrollTop(),
      headerHeight,
    });
  }

  /** @param {PointerEvent} event */
  function handlePointerStart(event) {
    const target = event.target;
    tapping = false;
    const handle =
      target instanceof HTMLElement ? target.dataset.resize : undefined;
    if (handle !== undefined) {
      if (!commit()) return false;
      const column = Number(handle);
      resizing = { column, x: event.clientX, width: layout.widths[column] };
      document.addEventListener("keydown", handleDragKeydown, true);
      return true;
    }
    if (
      !gridRef ||
      !(target instanceof Element) ||
      takesPress(target) ||
      !rowCount ||
      !columnCount
    ) {
      return false;
    }
    // A finger may be about to scroll. Its press counts on `click`.
    if (event.pointerType === "touch") {
      tapping = true;
      return false;
    }
    return press(event);
  }

  /** @param {MouseEvent} event */
  function handleClick(event) {
    if (!tapping) return;
    tapping = false;
    press(event);
    handlePointerEnd();
  }

  /**
   * Select what is under a pointer.
   * @param {MouseEvent} event
   * @returns {boolean} Whether a drag from there extends the selection.
   */
  function press(event) {
    if (!gridRef) return false;
    const bounds = gridRef.getBoundingClientRect();
    const rightToLeft = rtl();
    // The scrollbars belong to the grid's own box but are not cells. The
    // vertical one sits at the inline end in both directions.
    const fromStart = rightToLeft
      ? bounds.right - event.clientX
      : event.clientX - bounds.left;
    if (
      fromStart >= gridRef.clientWidth ||
      event.clientY - bounds.top >= gridRef.clientHeight - footerHeight
    ) {
      return false;
    }
    if (!commit()) {
      editorRef?.focus({ preventScroll: true });
      return false;
    }
    dragBounds = bounds;
    dragRtl = rightToLeft;
    dragX = event.clientX;
    dragY = event.clientY;
    const { row, column } = cellAtPointer(event.clientX, event.clientY);
    const last = { row: rowCount - 1, column: columnCount - 1 };

    dragCell = null;
    if (row < 0 && column < 0) {
      select({
        startRow: 0,
        startColumn: 0,
        endRow: last.row,
        endColumn: last.column,
      });
    } else if (row < 0 && column >= 0) {
      // The headings of the groups are the first of two rows.
      const group =
        event.clientY - bounds.top < headerHeight - rowHeight
          ? columnGroups.find(
              ({ start, end }) => column >= start && column <= end,
            )
          : undefined;
      const startColumn = group?.start ?? column;
      activeCell = { row: Math.max(activeRow, 0), column: startColumn };
      select({
        startRow: 0,
        startColumn,
        endRow: last.row,
        endColumn: group?.end ?? column,
      });
    } else if (column < 0) {
      activeCell = { row, column: Math.max(activeColumn, 0) };
      select({
        startRow: row,
        startColumn: 0,
        endRow: row,
        endColumn: last.column,
      });
    } else if (event.shiftKey && activeCell) {
      select(normalizeRange(activeCell, { row, column }));
      dragCell = activeCell;
    } else {
      select(null);
      activeCell = { row, column };
      dragCell = activeCell;
    }
    focusActiveCell();
    return dragCell !== null;
  }

  /**
   * Give cut-off header or cell text its full value in a `title` while the
   * pointer is over it. One listener serves every cell.
   * @param {PointerEvent} event
   */
  function handlePointerover(event) {
    const cell =
      event.target instanceof Element
        ? event.target.closest(".bx--data-grid__cell, .bx--data-grid__header")
        : null;
    const text = cell?.querySelector(".bx--data-grid__text");
    if (!cell || !(text instanceof HTMLElement)) return;
    const full =
      text.dataset.full ??
      (isTruncated(text) ? text.textContent?.trim() : undefined);
    if (full) cell.setAttribute("title", full);
    else cell.removeAttribute("title");
  }

  /** Keep the press from focusing the page or starting a text selection. */
  function handleMousedown(/** @type {MouseEvent} */ event) {
    const target = event.target;
    if (target instanceof Element && !takesPress(target)) {
      event.preventDefault();
    }
  }

  function extendDrag() {
    if (!dragCell) return;
    const hovered = cellAtPointer(dragX, dragY);
    const row = Math.min(Math.max(hovered.row, 0), rowCount - 1);
    const column = Math.min(Math.max(hovered.column, 0), columnCount - 1);
    select(normalizeRange(dragCell, { row, column }));
  }

  /**
   * @param {number} position
   * @param {number} near
   * @param {number} far
   */
  function edgeSpeed(position, near, far) {
    if (position < near) return Math.max(-32, (position - near) / 2);
    if (position > far) return Math.min(32, (position - far) / 2);
    return 0;
  }

  // Dragging past an edge of the scrolling area keeps scrolling there. The
  // frozen cells are before that edge, so a drag that begins in one scrolls
  // back only past the edge of the grid.
  function autoScroll() {
    dragFrame = 0;
    if (!gridRef || !dragBounds || !dragCell) return;
    const x = dragRtl ? dragBounds.right - dragX : dragX - dragBounds.left;
    const y = dragY - dragBounds.top;
    const dx = edgeSpeed(
      x,
      dragCell.column < frozenColumnCount
        ? 0
        : gutterWidth + layout.offsets[frozenColumnCount],
      gridRef.clientWidth,
    );
    const dy = edgeSpeed(
      y,
      dragCell.row < frozenRowCount
        ? 0
        : headerHeight + rowHeight * frozenRowCount,
      gridRef.clientHeight - footerHeight,
    );
    if (!dx && !dy) return;
    setScrollTop(getScrollTop() + dy);
    gridRef.scrollLeft += dragRtl ? -dx : dx;
    extendDrag();
    dragFrame = requestAnimationFrame(autoScroll);
  }

  /** @param {PointerEvent} event */
  function handlePointerMove(event) {
    if (resizing) {
      const { column, x, width } = resizing;
      const by = rtl() ? x - event.clientX : event.clientX - x;
      liveWidths = widthsWith(column, width + by);
      return;
    }
    dragX = event.clientX;
    dragY = event.clientY;
    extendDrag();
    if (!dragFrame) dragFrame = requestAnimationFrame(autoScroll);
  }

  function handlePointerEnd() {
    if (resizing) {
      const { column, width } = resizing;
      const widths = liveWidths;
      endResize();
      if (widths && widths[columns[column].key] !== width) {
        resizeColumn(column, widths);
      }
      return;
    }
    if (dragFrame) cancelAnimationFrame(dragFrame);
    dragFrame = 0;
    dragCell = null;
    dragBounds = null;
  }

  /** @param {UIEvent} event */
  function handleScroll(event) {
    const node = /** @type {HTMLElement} */ (event.currentTarget);
    const moved = node.scrollTop - paneTop;
    paneTop = node.scrollTop;
    // A wheel moves the rows by as much as it does anywhere else. A drag of
    // the scrollbar goes to the same place in the rows as in the pane.
    let top = paneTop;
    if (scaled) {
      const end = paneHeight - viewportHeight;
      const isAtEnd = paneTop <= 0 || paneTop >= end - 1;
      top = clampTop(
        Math.abs(moved) < 2 * viewportHeight && !(moved && isAtEnd)
          ? scrollTop + moved
          : scaleScroll(paneTop, end, totalHeight - viewportHeight),
      );
      alignWhenIdle();
    }
    const delta = top - scrollTop;
    // Stay ahead of the compositor: a fast scroll can move more than the
    // overscan before the next frame paints.
    const screen = Math.ceil(viewportHeight / rowHeight);
    lead = Math.max(-screen, Math.min(screen, Math.round(delta / rowHeight)));
    scrollTop = top;
    scrollStart = Math.abs(node.scrollLeft);
  }

  /**
   * The width of a character in the grid's own font, for numbers too long
   * for their cell. Cut with an ellipsis, 128,456,789 would read as 128,456.
   * @type {((char: string) => number) | undefined}
   */
  let charWidth;

  function measureCharacters() {
    if (!gridRef || typeof OffscreenCanvas === "undefined") return;
    const context = new OffscreenCanvas(1, 1).getContext("2d");
    if (!context) return;
    const style = getComputedStyle(gridRef);
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const spacing = Number.parseFloat(style.letterSpacing) || 0;
    /** @type {Map<string, number>} */
    const widths = new Map();
    charWidth = (char) => {
      let width = widths.get(char);
      if (width === undefined) {
        width = context.measureText(char).width + spacing;
        widths.set(char, width);
      }
      return width;
    };
  }

  onMount(() => {
    if (!gridRef) return;
    measureCharacters();
    const fonts = document.fonts;
    fonts?.addEventListener?.("loadingdone", measureCharacters);
    const stopObserving = observeResize(gridRef, (entry) => {
      // A grid that is not displayed measures zero. Keep the last size.
      if (entry.contentRect.width > 0) {
        viewportWidth = entry.contentRect.width;
        measured = true;
      }
      if (entry.contentRect.height > 0)
        viewportHeight = entry.contentRect.height;
    });
    // Only the `cell` and `empty` slots can put a control in a cell. Rows
    // and columns mount as the grid scrolls, so recheck when cells are
    // added.
    /** @type {MutationObserver | undefined} */
    let cellObserver;
    if (
      ($$slots.cell || $$slots.empty) &&
      typeof MutationObserver !== "undefined"
    ) {
      removeCellTabStops();
      cellObserver = new MutationObserver(removeCellTabStops);
      cellObserver.observe(gridRef, { childList: true, subtree: true });
    }
    return () => {
      cellObserver?.disconnect();
      stopObserving();
      clearTimeout(alignTimer);
      document.removeEventListener("keydown", handleDragKeydown, true);
      fonts?.removeEventListener?.("loadingdone", measureCharacters);
      if (dragFrame) cancelAnimationFrame(dragFrame);
    };
  });
</script>

<div
  bind:this={gridRef}
  {...$$restProps}
  role="grid"
  tabindex="-1"
  class="bx--data-grid {$$restProps.class ?? ''}"
  class:bx--data-grid--rows-failed={rowsFailed}
  class:bx--table-resize--dragging={resizing !== null}
  aria-label={labelText || $$restProps["aria-label"] || undefined}
  aria-rowcount={hasMore
    ? -1
    : headerRows + Math.max(rowCount, 1) + (footerRow ? 1 : 0)}
  aria-colcount={columnCount + (rowHeaders ? 1 : 0)}
  aria-multiselectable="true"
  aria-readonly={editable ? undefined : "true"}
  style:max-height={maxHeightStyle}
  style:--ccs-data-grid-row-height="{rowHeight}px"
  style:--ccs-data-grid-frozen-width="{gutterWidth +
    layout.offsets[frozenColumnCount]}px"
  style:--ccs-data-grid-empty-description={toCssString(
    String(emptyCellDescription),
  )}
  use:pointerDrag={{
    onStart: handlePointerStart,
    onMove: handlePointerMove,
    onEnd: handlePointerEnd,
  }}
  on:scroll={handleScroll}
  on:keydown={handleKeydown}
  on:keydown
  on:focusin={handleFocusin}
  on:mousedown={handleMousedown}
  on:click={handleClick}
  on:pointerover={handlePointerover}
  on:dblclick={handleDoubleClick}
  on:copy={handleCopy}
  on:cut={handleCopy}
  on:paste={handlePaste}
>
  <div
    role="rowgroup"
    class="bx--data-grid__pane"
    style:width="{totalWidth}px"
    style:height="{paneHeight}px"
  >
    {#if headerRows === 2}
      <div
        role="row"
        class="bx--data-grid__row bx--data-grid__row--header"
        aria-rowindex="1"
        style:top="0px"
      >
        {#each paintedGroups as { group, start, end } (start)}
          <div
            role="columnheader"
            class="bx--data-grid__header bx--data-grid__header--group"
            class:bx--data-grid__frozen={start < frozenColumnCount}
            class:bx--data-grid__frozen--edge={end === frozenColumnCount - 1}
            aria-colindex={start + columnOffset}
            aria-colspan={end - start + 1}
            style:width="{layout.offsets[end + 1] - layout.offsets[start]}px"
            style:--ccs-data-grid-x="{gutterWidth + layout.offsets[start]}px"
          >
            <span class="bx--data-grid__text">{group}</span>
          </div>
        {/each}
      </div>
    {/if}
    {#each rowIndices as rowIndex (rowIndex)}
      {@const header = rowIndex < 0}
      {@const row = shownRows[rowIndex]}
      {@const saved = rows[rowIndex]}
      {@const rowSelected =
        rowIndex >= selectionStartRow && rowIndex <= selectionEndRow}
      <div
        role="row"
        class="bx--data-grid__row"
        class:bx--data-grid__row--header={header}
        class:bx--data-grid__row--frozen={!header && rowIndex < frozenRowCount}
        class:bx--data-grid__row--frozen-edge={rowIndex === frozenRowCount - 1}
        aria-rowindex={rowIndex + 1 + headerRows}
        style:top="{headerHeight +
          rowIndex * rowHeight +
          (rowIndex < frozenRowCount ? 0 : rowShift)}px"
      >
        {#if rowHeaders}
          {#if header}
            <div
              role="columnheader"
              class="bx--data-grid__header bx--data-grid__header--corner bx--data-grid__frozen"
              class:bx--data-grid__header--tall={headerRows === 2}
              class:bx--data-grid__frozen--edge={frozenColumnCount === 0}
              aria-colindex="1"
              style:width="{gutterWidth}px"
              style:--ccs-data-grid-x="0px"
            >
              <span class="bx--visually-hidden">{selectAllDescription}</span>
            </div>
          {:else}
            <div
              role="rowheader"
              class="bx--data-grid__header bx--data-grid__header--row bx--data-grid__frozen"
              class:bx--data-grid__frozen--edge={frozenColumnCount === 0}
              class:bx--data-grid__header--selected={rowSelected ||
                rowIndex === activeRow}
              aria-colindex="1"
              style:width="{gutterWidth}px"
              style:--ccs-data-grid-x="0px"
            >
              {rowHeaderText(rowIndex)}
            </div>
          {/if}
        {/if}
        {#each columnIndices as columnIndex (columnIndex)}
          {@const column = columns[columnIndex]}
          {@const frozen = columnIndex < frozenColumnCount}
          {@const columnSelected =
            columnIndex >= selectionStartColumn &&
            columnIndex <= selectionEndColumn}
          {@const x = gutterWidth + layout.offsets[columnIndex]}
          {#if header}
            {@const title = column.title ?? column.key}
            {@const direction = column.key === sortKey ? sortDirection : "none"}
            {@const hasHandle = isResizable(column, resizable)}
            <div
              role="columnheader"
              class="bx--data-grid__header bx--data-grid__header--column"
              class:bx--table-header--resizable={hasHandle}
              class:bx--data-grid__header--tall={headerRows === 2 &&
                column.group === undefined}
              class:bx--data-grid__header--group-end={headerRows === 2 &&
                column.group !== columns[columnIndex + 1]?.group}
              aria-sort={column.sortable ? direction : undefined}
              aria-label={column.sortable || hasHandle ? title : undefined}
              class:bx--data-grid__frozen={frozen}
              class:bx--data-grid__frozen--edge={columnIndex ===
                frozenColumnCount - 1}
              class:bx--data-grid__header--selected={columnSelected ||
                columnIndex === activeColumn}
              class:bx--data-grid__cell--align-end={column.columnAlign ===
                "end"}
              class:bx--data-grid__cell--align-center={column.columnAlign ===
                "center"}
              aria-colindex={columnIndex + columnOffset}
              style:width="{layout.widths[columnIndex]}px"
              style:--ccs-data-grid-x="{x}px"
            >
              <slot name="cellHeader" {column} {columnIndex}>
                <span class="bx--data-grid__text">{title}</span>
              </slot>
              {#if column.sortable}
                <button
                  type="button"
                  class="bx--data-grid__sort"
                  class:bx--data-grid__sort--active={direction !== "none"}
                  class:bx--data-grid__sort--descending={direction ===
                    "descending"}
                  tabindex="-1"
                  data-sort={columnIndex}
                  aria-label={sortButtonDescription(title)}
                  on:click={() => sortBy(column)}
                >
                  {#if direction === "none"}
                    <ArrowsVertical />
                  {:else}
                    <ArrowUp />
                  {/if}
                </button>
              {/if}
              {#if hasHandle}
                <div
                  role="separator"
                  class="bx--table-resize__handle"
                  tabindex="-1"
                  data-resize={columnIndex}
                  data-dragging={resizing?.column === columnIndex || undefined}
                  aria-orientation="vertical"
                  aria-label={resizeHandleDescription(title)}
                  aria-valuenow={layout.widths[columnIndex]}
                  aria-valuemin={MIN_WIDTH}
                  aria-valuemax={MAX_WIDTH}
                ></div>
              {/if}
            </div>
          {:else}
            {@const selected = rowSelected && columnSelected}
            {@const active =
              rowIndex === activeRow && columnIndex === activeColumn}
            {@const value = row?.[column.key]}
            {@const text = cellText(row, column)}
            {@const changed =
              row !== saved && isChanged(changes, saved, column)}
            {@const typing =
              active && editing?.row === rowIndex && editing !== null}
            {@const cut =
              typeof value === "number" &&
              isNumberCut(
                text,
                layout.widths[columnIndex] - CELL_EDGES,
                charWidth,
              )}
            <div
              role="gridcell"
              class="bx--data-grid__cell"
              class:bx--data-grid__frozen={frozen}
              class:bx--data-grid__frozen--edge={columnIndex ===
                frozenColumnCount - 1}
              class:bx--data-grid__cell--changed={changed}
              class:bx--data-grid__cell--selected={selected}
              class:bx--data-grid__cell--active={active}
              class:bx--data-grid__cell--range-top={selected &&
                rowIndex === selectionStartRow}
              class:bx--data-grid__cell--range-bottom={selected &&
                rowIndex === selectionEndRow}
              class:bx--data-grid__cell--range-start={selected &&
                columnIndex === selectionStartColumn}
              class:bx--data-grid__cell--range-end={selected &&
                columnIndex === selectionEndColumn}
              class:bx--data-grid__cell--align-end={column.columnAlign ===
                "end"}
              class:bx--data-grid__cell--align-center={column.columnAlign ===
                "center"}
              aria-colindex={columnIndex + columnOffset}
              class:bx--data-grid__cell--editing={typing}
              class:bx--data-grid__cell--invalid={typing && editing?.invalid}
              aria-selected={selected}
              aria-readonly={editable && !isCellEditable(column, row)
                ? "true"
                : undefined}
              tabindex={active ? 0 : -1}
              data-row={rowIndex}
              data-column={columnIndex}
              style:width="{layout.widths[columnIndex]}px"
              style:--ccs-data-grid-x="{x}px"
            >
              {#if typing && editing}
                <input
                  bind:this={editorRef}
                  value={editing.text}
                  type="text"
                  class="bx--data-grid__editor"
                  autocomplete="off"
                  spellcheck="false"
                  aria-label={column.title ?? column.key}
                  aria-invalid={editing.invalid || undefined}
                  title={editing.invalid ? invalidText : undefined}
                  on:input={handleEditorInput}
                  on:blur={handleEditorBlur}
                />
                {#if editing.invalid}
                  <WarningFilled class="bx--data-grid__invalid-icon" />
                {/if}
              {:else if !row}
                <span class="bx--data-grid__placeholder"></span>
                <span class="bx--visually-hidden"
                  >{rowsFailed ? failedDescription : loadingText}</span
                >
              {:else}
                <slot
                  name="cell"
                  {row}
                  {rowIndex}
                  {column}
                  {columnIndex}
                  {value}
                >
                  {#if cut}
                    <span class="bx--data-grid__text" data-full={text}>
                      <span aria-hidden="true">###</span>
                      <span class="bx--visually-hidden">{text}</span>
                    </span>
                  {:else}
                    <span class="bx--data-grid__text">{text}</span>
                  {/if}
                </slot>
                {#if changed}
                  <span class="bx--visually-hidden"
                    >{changedDescription(cellText(saved, column))}</span
                  >
                {/if}
              {/if}
            </div>
          {/if}
        {/each}
      </div>
    {/each}
    {#if rowCount === 0}
      <div
        role="row"
        class="bx--data-grid__row"
        aria-rowindex={headerRows + 1}
        style:top="{headerHeight}px"
      >
        <div
          role="gridcell"
          class="bx--data-grid__cell"
          aria-colindex={columnOffset}
          aria-colspan={Math.max(columnCount, 1)}
          tabindex="0"
          style:width="{Math.max(layout.total, defaultColumnWidth)}px"
          style:--ccs-data-grid-x="{gutterWidth}px"
        >
          <slot name="empty">
            <span class="bx--data-grid__text">{emptyText}</span>
          </slot>
        </div>
      </div>
    {/if}
    {#if footerRow}
      <div
        role="row"
        class="bx--data-grid__row bx--data-grid__row--footer"
        aria-rowindex={headerRows + Math.max(rowCount, 1) + 1}
      >
        {#if rowHeaders}
          <div
            role="gridcell"
            class="bx--data-grid__header bx--data-grid__frozen"
            class:bx--data-grid__frozen--edge={frozenColumnCount === 0}
            aria-colindex="1"
            style:width="{gutterWidth}px"
            style:--ccs-data-grid-x="0px"
          ></div>
        {/if}
        {#each columnIndices as columnIndex (columnIndex)}
          {@const column = columns[columnIndex]}
          {@const value = footerRow[column.key]}
          {@const text = value === undefined ? "" : cellText(footerRow, column)}
          {@const cut =
            typeof value === "number" &&
            isNumberCut(
              text,
              layout.widths[columnIndex] - CELL_EDGES,
              charWidth,
            )}
          <div
            role="gridcell"
            class="bx--data-grid__header"
            class:bx--data-grid__frozen={columnIndex < frozenColumnCount}
            class:bx--data-grid__frozen--edge={columnIndex ===
              frozenColumnCount - 1}
            class:bx--data-grid__cell--align-end={column.columnAlign === "end"}
            class:bx--data-grid__cell--align-center={column.columnAlign ===
              "center"}
            aria-colindex={columnIndex + columnOffset}
            style:width="{layout.widths[columnIndex]}px"
            style:--ccs-data-grid-x="{gutterWidth +
              layout.offsets[columnIndex]}px"
          >
            {#if cut}
              <span class="bx--data-grid__text" data-full={text}>
                <span aria-hidden="true">###</span>
                <span class="bx--visually-hidden">{text}</span>
              </span>
            {:else}
              <span class="bx--data-grid__text">{text}</span>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
<div class="bx--visually-hidden" role="status" aria-live="polite">
  {announcement}
</div>
