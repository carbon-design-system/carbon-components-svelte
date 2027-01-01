// @ts-check
// Pure geometry, navigation and clipboard math for `DataGrid`. Nothing here
// reads the DOM: the grid paints a window of fixed-size rows and columns, so
// where everything sits follows from the scroll offsets and the column
// widths. That keeps a key press and a pointer move free of layout reads.
//
// Content coordinates run along the inline axis from the inline-start edge
// of the row header gutter. Column `c` starts at `gutterWidth + offsets[c]`.
// Along the block axis the column headers are `headerHeight` tall and data
// row `r` starts at `headerHeight + rowHeight * r`.

import { isSameValue } from "../DataTable/row-edit.js";

/**
 * @typedef {import("./data-grid-utils.js").DataGridCell} DataGridCell
 * @typedef {import("./data-grid-utils.js").DataGridRange} DataGridRange
 * @typedef {import("./data-grid-utils.js").DataGridChange} DataGridChange
 * @typedef {import("./data-grid-utils.js").EditableColumn} EditableColumn
 * @typedef {import("./data-grid-utils.js").UnsavedChanges} UnsavedChanges
 */

const ROW_HEIGHTS = new Map([
  ["compact", 24],
  ["short", 32],
  ["medium", 40],
  ["default", 48],
  ["tall", 64],
]);

/** @param {string | undefined} size */
export function rowHeightForSize(size) {
  return ROW_HEIGHTS.get(/** @type {string} */ (size)) ?? 32;
}

/**
 * @param {ReadonlyArray<{ width?: number; grow?: boolean }>} columns
 * @param {number} defaultWidth
 * @param {number} [available] - The width to fill, when a column grows.
 */
export function buildColumnLayout(columns, defaultWidth, available = 0) {
  const widths = columns.map(({ width }) =>
    typeof width === "number" && width > 0 ? width : defaultWidth,
  );
  let growing = columns.filter((column) => column.grow).length;
  let rest = available - widths.reduce((sum, width) => sum + width, 0);
  const offsets = [0];
  let total = 0;
  for (let i = 0; i < columns.length; i++) {
    if (columns[i].grow && rest > 0) {
      // Whole pixels, so the lines between columns stay sharp.
      const share = Math.floor(rest / growing);
      widths[i] += share;
      rest -= share;
      growing--;
    }
    total += widths[i];
    offsets.push(total);
  }
  return { widths, offsets, total };
}

/**
 * Whether a number's text is wider than its cell. Adds up the width of each
 * character, so no cell is measured. `false` until the widths are known.
 * @param {string} text
 * @param {number} available
 * @param {((char: string) => number) | undefined} charWidth
 */
export function isNumberCut(text, available, charWidth) {
  if (!charWidth) return false;
  let width = 0;
  for (const char of text) {
    width += charWidth(char);
    if (width > available) return true;
  }
  return false;
}

/**
 * @param {ReadonlyArray<number>} offsets
 * @param {number} x
 * @returns {number}
 */
export function findOffsetIndex(offsets, x) {
  const count = offsets.length - 1;
  if (count <= 0) return -1;
  if (!(x > 0)) return 0;
  if (x >= offsets[count]) return count - 1;
  let low = 0;
  let high = count - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (offsets[middle] <= x) low = middle;
    else high = middle - 1;
  }
  return low;
}

/**
 * @param {Object} options
 * @param {ReadonlyArray<number>} options.offsets
 * @param {number} options.frozenColumns
 * @param {number} options.gutterWidth
 * @param {number} options.scrollStart - Distance scrolled from the inline start, never negative.
 * @param {number} options.viewportWidth
 * @param {number} options.overscan
 * @returns {{ start: number, end: number }}
 */
export function getColumnWindow({
  offsets,
  frozenColumns,
  gutterWidth,
  scrollStart,
  viewportWidth,
  overscan,
}) {
  const count = offsets.length - 1;
  const first = Math.min(Math.max(frozenColumns, 0), Math.max(count, 0));
  if (first >= count) return { start: count, end: count };
  // The scrolling columns show to the inline end of the frozen ones.
  const from = scrollStart + offsets[first];
  const to = scrollStart + viewportWidth - gutterWidth;
  const start = Math.max(first, findOffsetIndex(offsets, from) - overscan);
  const end = Math.min(count, findOffsetIndex(offsets, to) + 1 + overscan);
  return { start, end: Math.max(start, end) };
}

/**
 * @param {Object} options
 * @param {number} options.rowCount
 * @param {number} options.rowHeight
 * @param {number} options.frozenRows
 * @param {number} options.scrollTop
 * @param {number} options.viewportHeight
 * @param {number} options.overscan
 * @param {number} [options.headerHeight]
 * @param {number} [options.lead] - Signed rows the last scroll moved. The window reaches that far ahead.
 * @returns {{ start: number, end: number }}
 */
export function getRowWindow({
  rowCount,
  rowHeight,
  frozenRows,
  scrollTop,
  viewportHeight,
  overscan,
  headerHeight = rowHeight,
  lead = 0,
}) {
  const first = Math.min(Math.max(frozenRows, 0), Math.max(rowCount, 0));
  if (first >= rowCount || !(rowHeight > 0)) {
    return { start: rowCount, end: rowCount };
  }
  // The first row below the frozen ones is `first` plus the rows scrolled
  // away.
  const top = first + Math.floor(Math.max(scrollTop, 0) / rowHeight);
  const bottom = Math.ceil(
    (scrollTop + viewportHeight - headerHeight) / rowHeight,
  );
  const ahead = Math.max(0, lead);
  const behind = Math.max(0, -lead);
  const start = Math.min(rowCount, Math.max(first, top - overscan - behind));
  const end = Math.min(rowCount, Math.max(start, bottom + overscan + ahead));
  return { start, end };
}

/**
 * @param {string} key
 * @param {DataGridCell} cell
 * @param {Object} options
 * @param {number} options.rowCount
 * @param {number} options.columnCount
 * @param {number} options.pageRows
 * @param {number} options.pageColumns
 * @param {boolean} [options.ctrl]
 * @param {boolean} [options.alt]
 * @returns {DataGridCell | null} `null` for a key that does not move.
 */
export function moveCell(
  key,
  cell,
  { rowCount, columnCount, pageRows, pageColumns, ctrl = false, alt = false },
) {
  const lastRow = rowCount - 1;
  const lastColumn = columnCount - 1;
  let { row, column } = cell;
  switch (key) {
    case "ArrowUp":
      row = ctrl ? 0 : row - 1;
      break;
    case "ArrowDown":
      row = ctrl ? lastRow : row + 1;
      break;
    case "ArrowLeft":
      column = ctrl ? 0 : column - 1;
      break;
    case "ArrowRight":
      column = ctrl ? lastColumn : column + 1;
      break;
    case "Home":
      column = 0;
      if (ctrl) row = 0;
      break;
    case "End":
      column = lastColumn;
      if (ctrl) row = lastRow;
      break;
    case "PageUp":
      if (alt) column -= pageColumns;
      else row -= pageRows;
      break;
    case "PageDown":
      if (alt) column += pageColumns;
      else row += pageRows;
      break;
    default:
      return null;
  }
  return {
    row: Math.min(Math.max(row, 0), Math.max(lastRow, 0)),
    column: Math.min(Math.max(column, 0), Math.max(lastColumn, 0)),
  };
}

/**
 * @param {DataGridCell} a
 * @param {DataGridCell} b
 * @returns {DataGridRange}
 */
export function normalizeRange(a, b) {
  return {
    startRow: Math.min(a.row, b.row),
    startColumn: Math.min(a.column, b.column),
    endRow: Math.max(a.row, b.row),
    endColumn: Math.max(a.column, b.column),
  };
}

/**
 * @param {DataGridRange | null | undefined} a
 * @param {DataGridRange | null | undefined} b
 */
export function rangesEqual(a, b) {
  if (!a || !b) return !a && !b;
  return (
    a.startRow === b.startRow &&
    a.startColumn === b.startColumn &&
    a.endRow === b.endRow &&
    a.endColumn === b.endColumn
  );
}

/**
 * @param {DataGridRange | null | undefined} selection
 * @param {DataGridCell} active
 * @returns {DataGridCell}
 */
export function getFarCorner(selection, active) {
  if (!selection) return active;
  const { startRow, endRow, startColumn, endColumn } = selection;
  /** @type {(at: number, start: number, end: number) => number} */
  const opposite = (at, start, end) => {
    if (at === start) return end;
    return at === end ? start : at;
  };
  return {
    row: opposite(active.row, startRow, endRow),
    column: opposite(active.column, startColumn, endColumn),
  };
}

/**
 * @param {DataGridRange | null | undefined} selection
 * @param {DataGridCell} active
 * @param {DataGridCell} far
 * @returns {DataGridRange}
 */
export function extendRange(selection, active, far) {
  const range = normalizeRange(active, far);
  if (!selection) return range;
  const { startRow, endRow, startColumn, endColumn } = selection;
  if (far.row === active.row && startRow < far.row && far.row < endRow) {
    range.startRow = startRow;
    range.endRow = endRow;
  }
  if (
    far.column === active.column &&
    startColumn < far.column &&
    far.column < endColumn
  ) {
    range.startColumn = startColumn;
    range.endColumn = endColumn;
  }
  return range;
}

/**
 * @param {Object} options
 * @param {DataGridCell} options.cell
 * @param {ReadonlyArray<number>} options.offsets
 * @param {number} options.rowCount
 * @param {number} options.rowHeight
 * @param {number} options.frozenRows
 * @param {number} options.frozenColumns
 * @param {number} options.gutterWidth
 * @param {number} options.scrollStart
 * @param {number} options.scrollTop
 * @param {number} options.viewportWidth
 * @param {number} options.viewportHeight
 * @param {number} [options.headerHeight]
 * @param {boolean} [options.resetRow] - Scroll to the top for a frozen row. The cell moved to it along the block axis.
 * @param {boolean} [options.resetColumn] - Scroll to the inline start for a frozen column. The cell moved to it along the inline axis.
 * @returns {{ scrollStart: number, scrollTop: number }}
 */
export function getRevealScroll({
  cell,
  offsets,
  rowCount,
  rowHeight,
  frozenRows,
  frozenColumns,
  gutterWidth,
  scrollStart,
  scrollTop,
  viewportWidth,
  viewportHeight,
  headerHeight = rowHeight,
  resetRow = false,
  resetColumn = false,
}) {
  const columnCount = offsets.length - 1;
  let nextStart = scrollStart;
  let nextTop = scrollTop;

  // A frozen cell never moves, so it is always in view. Moving to one still
  // brings the start of that axis back, as Home does on a spreadsheet.
  if (cell.column < frozenColumns) {
    if (resetColumn) nextStart = 0;
  } else if (cell.column < columnCount) {
    const stuck = gutterWidth + offsets[Math.min(frozenColumns, columnCount)];
    const from = gutterWidth + offsets[cell.column];
    const to = gutterWidth + offsets[cell.column + 1];
    if (from < scrollStart + stuck) nextStart = from - stuck;
    else if (to > scrollStart + viewportWidth) nextStart = to - viewportWidth;
    const maxStart = Math.max(
      0,
      gutterWidth + offsets[columnCount] - viewportWidth,
    );
    nextStart = Math.min(Math.max(nextStart, 0), maxStart);
  }

  if (cell.row < frozenRows) {
    if (resetRow) nextTop = 0;
  } else if (cell.row < rowCount) {
    const stuck = headerHeight + rowHeight * Math.min(frozenRows, rowCount);
    const from = headerHeight + rowHeight * cell.row;
    const to = from + rowHeight;
    if (from < scrollTop + stuck) nextTop = from - stuck;
    else if (to > scrollTop + viewportHeight) nextTop = to - viewportHeight;
    const maxTop = Math.max(
      0,
      headerHeight + rowHeight * rowCount - viewportHeight,
    );
    nextTop = Math.min(Math.max(nextTop, 0), maxTop);
  }

  return { scrollStart: nextStart, scrollTop: nextTop };
}

/**
 * @param {Object} options
 * @param {number} options.x - From the viewport's inline-start edge.
 * @param {number} options.y - From the viewport's block-start edge.
 * @param {ReadonlyArray<number>} options.offsets
 * @param {number} options.rowCount
 * @param {number} options.rowHeight
 * @param {number} options.frozenRows
 * @param {number} options.frozenColumns
 * @param {number} options.gutterWidth
 * @param {number} options.scrollStart
 * @param {number} options.scrollTop
 * @param {number} [options.headerHeight]
 * @returns {DataGridCell}
 */
export function getCellAtPoint({
  x,
  y,
  offsets,
  rowCount,
  rowHeight,
  frozenRows,
  frozenColumns,
  gutterWidth,
  scrollStart,
  scrollTop,
  headerHeight = rowHeight,
}) {
  const columnCount = offsets.length - 1;
  const stuckWidth =
    gutterWidth + offsets[Math.min(Math.max(frozenColumns, 0), columnCount)];
  const stuckHeight =
    headerHeight + rowHeight * Math.min(Math.max(frozenRows, 0), rowCount);
  const contentX = x < stuckWidth ? x : x + scrollStart;
  const contentY = y < stuckHeight ? y : y + scrollTop;

  const column =
    contentX < gutterWidth
      ? -1
      : findOffsetIndex(offsets, contentX - gutterWidth);
  const row =
    contentY < headerHeight
      ? -1
      : Math.min(
          rowCount - 1,
          Math.floor((contentY - headerHeight) / rowHeight),
        );
  return { row, column };
}

// As far as people go from an end of a long grid with the wheel.
const ALIGNED_EDGE = 100_000;

/**
 * @param {number} at
 * @param {number} from
 * @param {number} to
 */
export function scaleScroll(at, from, to) {
  if (at <= ALIGNED_EDGE) return at;
  if (at >= from - ALIGNED_EDGE) return to - (from - at);
  const ratio = (to - 2 * ALIGNED_EDGE) / (from - 2 * ALIGNED_EDGE);
  return ALIGNED_EDGE + (at - ALIGNED_EDGE) * ratio;
}

const RE_NEEDS_QUOTES = /[\t\n\r"]/;

/** @param {string} field */
function quoteField(field) {
  return RE_NEEDS_QUOTES.test(field)
    ? `"${field.replaceAll('"', '""')}"`
    : field;
}

/** @param {ReadonlyArray<ReadonlyArray<string>>} matrix */
export function toTsv(matrix) {
  const text = matrix.map((row) => row.map(quoteField).join("\t")).join("\n");
  // An empty last line would read as the break that closes the one before it.
  return text === "" || text.endsWith("\n") ? `${text}\n` : text;
}

/** @param {string} text */
function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** @param {ReadonlyArray<ReadonlyArray<string>>} matrix */
export function toHtmlTable(matrix) {
  const rows = matrix
    .map(
      (row) =>
        `<tr>${row.map((field) => `<td>${escapeHtml(field)}</td>`).join("")}</tr>`,
    )
    .join("");
  return `<table><tbody>${rows}</tbody></table>`;
}

/**
 * @param {string} text
 * @returns {string[][]}
 */
export function parseTsv(text) {
  if (text === "") return [];
  /** @type {string[][]} */
  const rows = [];
  /** @type {string[]} */
  let row = [];
  let field = "";
  let quoted = false;
  let width = 0;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') {
        field += char;
      } else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
      }
    } else if (char === '"' && field === "") {
      quoted = true;
    } else if (char === "\t") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      width = Math.max(width, row.length);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  // A closing line break ends the last row; it does not start another.
  const endedWithBreak = row.length === 0 && field === "";
  if (!endedWithBreak) {
    row.push(field);
    rows.push(row);
    width = Math.max(width, row.length);
  }

  for (const filled of rows) {
    while (filled.length < width) filled.push("");
  }
  return rows;
}

/**
 * @param {Object} options
 * @param {ReadonlyArray<ReadonlyArray<string>>} options.matrix
 * @param {DataGridRange | null | undefined} options.selection
 * @param {DataGridCell} options.active
 * @param {number} options.rowCount
 * @param {number} options.columnCount
 * @returns {{ range: DataGridRange, truncated: boolean } | null}
 */
export function getPasteRange({
  matrix,
  selection,
  active,
  rowCount,
  columnCount,
}) {
  const height = matrix.length;
  const width = matrix[0]?.length ?? 0;
  if (height === 0 || width === 0 || rowCount === 0 || columnCount === 0) {
    return null;
  }
  // One value pasted over a selection fills the selection.
  if (selection && height === 1 && width === 1) {
    return { range: selection, truncated: false };
  }
  const startRow = selection ? selection.startRow : active.row;
  const startColumn = selection ? selection.startColumn : active.column;
  const endRow = startRow + height - 1;
  const endColumn = startColumn + width - 1;
  return {
    range: {
      startRow,
      startColumn,
      endRow: Math.min(endRow, rowCount - 1),
      endColumn: Math.min(endColumn, columnCount - 1),
    },
    truncated: endRow > rowCount - 1 || endColumn > columnCount - 1,
  };
}

/**
 * New rows with a pasted matrix written over `range`, by each column's
 * `key`. A matrix smaller than the range repeats, so one value fills it.
 * Rows outside the range are the same objects, and nothing passed in
 * changes. Runs on the server.
 * @template {object} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {ReadonlyArray<{ key: string }>} columns
 * @param {{ matrix: ReadonlyArray<ReadonlyArray<string>>; range: DataGridRange }} paste - The `paste` event's `detail`.
 * @param {(text: string, column: { key: string }, row: Row) => any} [toValue] - Turns pasted text into a value. Defaults to the text.
 * @returns {Row[]}
 */
export function applyDataGridPaste(
  rows,
  columns,
  { matrix, range },
  toValue = (text) => text,
) {
  const next = rows.slice();
  const height = matrix.length;
  const width = matrix[0]?.length ?? 0;
  if (height === 0 || width === 0) return next;
  const endRow = Math.min(range.endRow, rows.length - 1);
  const endColumn = Math.min(range.endColumn, columns.length - 1);
  for (let r = range.startRow; r <= endRow; r++) {
    const source = rows[r];
    const line = matrix[(r - range.startRow) % height];
    /** @type {Record<string, any>} */
    const row = { ...source };
    for (let c = range.startColumn; c <= endColumn; c++) {
      const column = columns[c];
      row[column.key] = toValue(
        line[(c - range.startColumn) % width] ?? "",
        column,
        source,
      );
    }
    next[r] = /** @type {Row} */ (row);
  }
  return next;
}

/**
 * @param {EditableColumn | undefined} column
 * @param {Record<string, any> | undefined} row
 */
export function isCellEditable(column, row) {
  if (!column?.editable || !row) return false;
  return column.editable === true || column.editable(row);
}

/**
 * The value of a text, or `undefined` when the column can't take it.
 * @param {string} text
 * @param {EditableColumn} column
 * @param {Record<string, any>} row
 */
export function parseCell(text, column, row) {
  const value = column.parse ? column.parse(text, row) : text;
  return Number.isNaN(value) ? undefined : value;
}

/**
 * What a matrix of texts changes in the cells of a range. A matrix smaller
 * than the range repeats. A cell that isn't editable or can't take its text
 * keeps its value and counts as refused.
 * @param {ReadonlyArray<ReadonlyArray<string>>} matrix
 * @param {DataGridRange} range
 * @param {ReadonlyArray<Record<string, any>>} rows
 * @param {ReadonlyArray<EditableColumn>} columns
 */
export function getChanges(matrix, range, rows, columns) {
  /** @type {DataGridChange[]} */
  const changes = [];
  let refused = 0;
  for (let row = range.startRow; row <= range.endRow; row++) {
    const line = matrix[(row - range.startRow) % matrix.length];
    for (let column = range.startColumn; column <= range.endColumn; column++) {
      const definition = columns[column];
      const text = line[(column - range.startColumn) % line.length];
      const value = isCellEditable(definition, rows[row])
        ? parseCell(text, definition, rows[row])
        : undefined;
      if (value === undefined) {
        refused++;
        continue;
      }
      const { key } = definition;
      const previous = rows[row][key];
      if (!Object.is(value, previous)) {
        changes.push({ row, column, key, value, previous });
      }
    }
  }
  return { changes, refused };
}

/**
 * New rows with the values of a `change` event. Rows that keep their values
 * are the same objects, and nothing passed in changes. Runs on the server.
 * @template {object} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {{ changes: ReadonlyArray<DataGridChange> }} detail - The `change` event's `detail`.
 * @returns {Row[]}
 */
export function applyDataGridChange(rows, { changes }) {
  const next = rows.slice();
  for (const { row, key, value } of changes) {
    // A server gets these from a request, where "__proto__" can be either one.
    if (typeof row !== "number" || key === "__proto__") continue;
    if (!next[row]) continue;
    if (next[row] === rows[row]) next[row] = { ...rows[row] };
    // eslint-disable-next-line no-restricted-syntax -- `row` is a number
    /** @type {Record<string, any>} */ (next[row])[key] = value;
  }
  return next;
}

/**
 * @param {UnsavedChanges | undefined} changes
 * @param {Record<string, any> | undefined} row
 */
function unsavedOf(changes, row) {
  return row?.id === undefined ? undefined : changes?.[row.id];
}

/**
 * @template {Record<string, any> | undefined} Row
 * @param {Row} row
 * @param {UnsavedChanges | undefined} changes
 * @returns {Row}
 */
export function withUnsavedValues(row, changes) {
  const values = unsavedOf(changes, row);
  return values ? { ...row, ...values } : row;
}

/**
 * @template {Record<string, any> | undefined} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {UnsavedChanges | undefined} changes
 * @returns {ReadonlyArray<Row>}
 */
export function withUnsaved(rows, changes) {
  if (!changes || Object.keys(changes).length === 0) return rows;
  return rows.map((row) => withUnsavedValues(row, changes));
}

/**
 * @param {UnsavedChanges | undefined} changes
 * @param {Record<string, any> | undefined} row
 * @param {{ key: string }} column
 */
export function isChanged(changes, row, { key }) {
  return Object.hasOwn(unsavedOf(changes, row) ?? {}, key);
}

/**
 * @param {UnsavedChanges} changes
 * @param {ReadonlyArray<Record<string, any> | undefined>} rows - The saved ones
 * @param {ReadonlyArray<DataGridChange>} cells
 * @returns {Record<string, Record<string, any>>}
 */
export function writeChanges(changes, rows, cells) {
  /** @type {Map<string, Map<string, any>>} */
  const edited = new Map();
  for (const { row, key, value } of cells) {
    const saved = rows[row];
    if (saved?.id === undefined) continue;
    const id = String(saved.id);
    let values = edited.get(id);
    if (!values) {
      values = new Map(Object.entries(changes[id] ?? {}));
      edited.set(id, values);
    }
    if (isSameValue(value, saved[key])) values.delete(key);
    else values.set(key, value);
  }
  const next = new Map(Object.entries(changes));
  for (const [id, values] of edited) {
    if (values.size > 0) next.set(id, Object.fromEntries(values));
    else next.delete(id);
  }
  return Object.fromEntries(next);
}

/**
 * @param {ReadonlyArray<{ group?: string }>} columns
 * @param {number} frozenColumns
 */
export function getColumnGroups(columns, frozenColumns) {
  /** @type {Array<{ group: string; start: number; end: number }>} */
  const groups = [];
  for (const [index, { group }] of columns.entries()) {
    if (group === undefined) continue;
    const last = groups[groups.length - 1];
    if (
      last?.group === group &&
      last.end === index - 1 &&
      index !== frozenColumns
    ) {
      last.end = index;
    } else {
      groups.push({ group, start: index, end: index });
    }
  }
  return groups;
}

/**
 * @param {ReadonlyArray<unknown>} rows
 * @param {{ rowCount: number, frozenRows: number, top: number, screen: number }} view
 */
export function missingRange(rows, { rowCount, frozenRows, top, screen }) {
  /** @param {number} start @param {number} end */
  const trim = (start, end) => {
    let startRow = start;
    let endRow = end;
    while (startRow <= endRow && rows[startRow]) startRow++;
    while (endRow > startRow && rows[endRow]) endRow--;
    return startRow <= endRow ? { startRow, endRow } : null;
  };
  // The frozen rows are always in view, so they come first.
  return (
    trim(0, frozenRows - 1) ??
    trim(
      Math.max(0, top + frozenRows - screen),
      Math.min(rowCount, top + frozenRows + 2 * screen) - 1,
    )
  );
}

/**
 * @template {{ key: string }} Column
 * @param {ReadonlyArray<Column>} columns
 * @param {Readonly<Record<string, number>>} widths
 */
export function withWidths(columns, widths) {
  return columns.map((column) =>
    widths[column.key] === undefined
      ? column
      : { ...column, width: widths[column.key], grow: false },
  );
}
