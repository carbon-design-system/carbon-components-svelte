// @ts-check
import { BoundedFifoCache } from "../utils/bounded-fifo-cache.js";
import { deepEqual } from "../utils/deep-equal.js";

/**
 * Lightweight deep equality check optimized for DataTable rows.
 * Compares arrays of row objects by first checking IDs (fast path),
 * then falling back to deep object comparison to handle nested structures.
 * @template T
 * @param {ReadonlyArray<T> | null} a - First array of rows to compare
 * @param {ReadonlyArray<T> | null} b - Second array of rows to compare
 * @returns {boolean} True if row arrays are deeply equal, false otherwise
 */
export function rowsEqual(a, b) {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if (!Array.isArray(a) || !Array.isArray(b)) return false;

  if (a.length !== b.length) return false;

  for (let i = 0; i < a.length; i++) {
    if (a[i]?.id !== b[i]?.id) return false;
  }

  for (let i = 0; i < a.length; i++) {
    const rowA = a[i];
    const rowB = b[i];

    if (rowA === rowB) continue;

    if (!deepEqual(rowA, rowB)) return false;
  }

  return true;
}

const RE_IGNORE_ROW_CLICK = /^bx--(overflow-menu|checkbox|radio-button)/;

/**
 * Returns true if the element's class list indicates the click target
 * is an overflow menu, checkbox, or radio button (row click should be ignored).
 * @param {EventTarget | null} target - The event target (e.g., from a click event)
 * @returns {boolean}
 */
export function shouldIgnoreRowClick(target) {
  if (!target || !("classList" in target)) return false;
  const element = /** @type {HTMLElement} */ (target);
  if (element.closest(".bx--table-reorder")) return true;
  return [...element.classList].some((name) => RE_IGNORE_ROW_CLICK.test(name));
}

const PATH_SPLIT_REGEX = /[.[\]'"]/;
const MAX_PATH_CACHE_SIZE = 1000;
/** @type {BoundedFifoCache<string, string[]>} */
const pathCache = new BoundedFifoCache(MAX_PATH_CACHE_SIZE);

/**
 * The keys of a nested path like "contact.company".
 * @param {string} path
 * @returns {ReadonlyArray<string>}
 */
export function splitPath(path) {
  let segments = pathCache.get(path);
  if (!segments) {
    segments = path.split(PATH_SPLIT_REGEX).filter((p) => p);
    if (segments.length > 1) {
      pathCache.set(path, segments);
    }
  }
  return segments;
}

/**
 * Resolves a nested property path in an object.
 * Supports both direct property access and nested paths like "contact.company".
 * @template {Record<string, unknown>} T
 * @param {T} object - The object to resolve the path from
 * @param {string} path - The property path (e.g., "name" or "contact.company")
 * @returns {unknown} The resolved value, or undefined if the path doesn't exist
 */
export function resolvePath(object, path) {
  if (path in object) return object[path];

  return splitPath(path).reduce(
    /**
     * @param {unknown} acc
     * @param {string} p
     * @returns {unknown}
     */
    (acc, p) =>
      acc && typeof acc === "object"
        ? /** @type {Record<string, unknown>} */ (acc)[p]
        : acc,
    object,
  );
}

/**
 * The given page, or the last one that has rows.
 * @param {number} page - The current page number (1-indexed)
 * @param {number} rowCount
 * @param {number} pageSize - The number of items per page
 * @returns {number}
 */
export function clampPage(page, rowCount, pageSize) {
  if (!(pageSize > 0)) return page;
  return Math.min(page, Math.max(Math.ceil(rowCount / pageSize), 1));
}

/**
 * Paginates an array of rows based on page number and page size.
 * @template {Record<string, unknown>} Row
 * @param {ReadonlyArray<Row>} rows - The rows to paginate
 * @param {number} page - The current page number (1-indexed)
 * @param {number} pageSize - The number of items per page
 * @returns {ReadonlyArray<Row>} The paginated rows, or all rows if pagination is disabled
 */
export function getDisplayedRows(rows, page, pageSize) {
  if (page && pageSize) {
    return rows.slice((page - 1) * pageSize, page * pageSize);
  }
  return rows;
}

/**
 * Formats header width styles for table headers.
 * Combines width and minWidth into a CSS style string.
 * @template {object} Header
 * @param {Header & { width?: string | null | number; minWidth?: string | null | number; [key: string]: unknown }} header - The header object
 * @returns {string | undefined} The formatted style string, or undefined if no width styles
 */
export function formatHeaderWidth(header) {
  const styles = [
    header.width && `width: ${header.width}`,
    header.minWidth && `min-width: ${header.minWidth}`,
  ].filter(Boolean);
  if (styles.length === 0) return undefined;
  return styles.join(";");
}

// One collator for every call: localeCompare with options builds a new one
// each time, ~30x slower. No locale, so it follows the user's.
const collator = new Intl.Collator(undefined, {
  // Enable numeric sorting for strings that look like numbers
  // E.g., "10" should come after "2"
  numeric: true,
  // Comparison is case- and accent-insensitive
  // E.g., "apple" == "Apple", "café" == "cafe"
  sensitivity: "base",
});

/**
 * A column's name away from its group's heading: "Q1 Plan" for the column
 * "Plan" in the group "Q1".
 * @param {{ key: unknown; value?: unknown; group?: string }} header
 * @returns {string}
 */
export function headerText(header) {
  const name = String(header.value ?? header.key);
  return header.group ? `${header.group} ${name}` : name;
}

/**
 * What a column holds, from its first value. An empty column, or one with
 * formatted text, holds numbers when it is aligned to the end.
 * @param {ReadonlyArray<Record<string, unknown>>} rows
 * @param {{ key: string; kind?: "number"; columnAlign?: "start" | "end" }} header
 * @returns {"text" | "number" | "date"}
 */
export function columnType(rows, header) {
  if (header.kind === "number") return "number";
  for (const row of rows) {
    const value = resolvePath(row, header.key);
    if (value === undefined || value === null || value === "") continue;
    if (typeof value === "number") return "number";
    if (value instanceof Date) return "date";
    break;
  }
  return header.columnAlign === "end" ? "number" : "text";
}

/**
 * Splits headers into runs of neighbors with the same `group`, so hiding or
 * moving a column can't leave a heading over the wrong columns. One that is
 * pinned and one that scrolls can't share a heading.
 * @template {{ group?: string; columnPinned?: "start" | "end" }} Header
 * @param {ReadonlyArray<Header>} headers
 * @returns {Array<{ group: string | undefined; headers: Header[] }>}
 */
export function groupHeaders(headers) {
  /** @type {Array<{ group: string | undefined; headers: Header[] }>} */
  const runs = [];
  for (const header of headers) {
    const group = header.group || undefined;
    const last = runs[runs.length - 1];
    if (
      last &&
      last.group === group &&
      last.headers[0].columnPinned === header.columnPinned
    ) {
      last.headers.push(header);
    } else runs.push({ group, headers: [header] });
  }
  return runs;
}

/**
 * Compares two values for sorting in a data table.
 * Handles numbers, strings, null/undefined values, and custom sort functions.
 * @template T
 * @param {T} itemA - First value to compare
 * @param {T} itemB - Second value to compare
 * @param {boolean} ascending - Whether to sort in ascending order
 * @param {((a: T, b: T) => number) | false | undefined} customSort - Optional custom sort function
 * @returns {number} Negative if a < b (ascending) or a > b (descending), positive if a > b (ascending) or a < b (descending), 0 if equal
 */
export function compareValues(itemA, itemB, ascending, customSort) {
  if (customSort) {
    const result = customSort(itemA, itemB);
    return ascending ? result : -result;
  }

  let result;

  if (typeof itemA === "number" && typeof itemB === "number") {
    result = itemA - itemB;
  } else {
    if ([itemA, itemB].every((item) => !item && item !== 0)) {
      result = 0;
    } else if (!itemA && itemA !== 0) {
      result = 1;
    } else if (!itemB && itemB !== 0) {
      result = -1;
    } else {
      result = collator.compare(String(itemA), String(itemB));
    }
  }

  return ascending ? result : -result;
}

// Leading characters a spreadsheet interprets as the start of a formula.
const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

// Not a formula. A leading "+" is left out: it is often a phone number,
// which a spreadsheet would turn into a plain number.
const NEGATIVE_NUMBER_REGEX = /^-(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i;

/**
 * Stringifies a cell value for CSV output.
 * @param {unknown} value - The resolved cell value
 * @returns {string} The value as a string; empty for null and undefined
 */
function stringifyCsvValue(value) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/**
 * Quotes and escapes a single CSV field per RFC 4180.
 * @param {string} field - The stringified field value
 * @param {string} delimiter - The field delimiter
 * @param {boolean} escapeFormulas - Whether to neutralize spreadsheet formulas
 * @returns {string} The escaped field
 */
function escapeCsvField(field, delimiter, escapeFormulas) {
  const value =
    escapeFormulas &&
    FORMULA_PREFIX_REGEX.test(field) &&
    !NEGATIVE_NUMBER_REGEX.test(field)
      ? `'${field}`
      : field;

  if (
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes("\r") ||
    value.includes("\n")
  ) {
    return `"${value.replaceAll('"', '""')}"`;
  }

  return value;
}

/**
 * @typedef {object} ToCsvHeader
 * @property {string} key - Column key; supports nested paths like "contact.company"
 * @property {unknown} [value] - Column label; falls back to the key
 * @property {string} [group] - Name of the column's group, written before its label
 * @property {boolean} [empty] - Whether the column renders no data
 * @property {boolean} [columnHidden] - Whether the column is hidden; hidden columns are skipped
 * @property {(item: unknown, row: Record<string, unknown>) => unknown} [display] - Formats the cell value
 */

/**
 * @typedef {object} ToCsvOptions
 * @property {string} [delimiter] - Field delimiter. Defaults to ","
 * @property {boolean} [includeHeaders] - Whether to emit the header row. Defaults to true
 * @property {boolean} [escapeFormulas] - Whether to prefix fields starting with "=", "+", "-", "@", tab, or carriage return with a single quote. Negative numbers are left as they are. Defaults to true
 * @property {string} [newline] - Line ending. Defaults to "\r\n"
 */

/**
 * Serializes data table headers and rows to a CSV string.
 * Skips empty and hidden columns, resolves nested keys, and applies `display`
 * formatting so the export matches the rendered table.
 * @template {Record<string, unknown>} Row
 * @param {ReadonlyArray<ToCsvHeader>} headers - The data table headers
 * @param {ReadonlyArray<Row>} rows - The rows to serialize
 * @param {ToCsvOptions} [options] - Serialization options
 * @returns {string} The CSV string
 */
export function toCsv(headers, rows, options = {}) {
  const {
    delimiter = ",",
    includeHeaders = true,
    escapeFormulas = true,
    newline = "\r\n",
  } = options;

  const columns = headers.filter(
    (header) => !header.empty && !header.columnHidden,
  );
  /** @type {string[]} */
  const lines = [];

  if (includeHeaders) {
    lines.push(
      columns
        .map((header) =>
          escapeCsvField(
            header.group
              ? headerText(header)
              : stringifyCsvValue(header.value ?? header.key),
            delimiter,
            escapeFormulas,
          ),
        )
        .join(delimiter),
    );
  }

  for (const row of rows) {
    lines.push(
      columns
        .map((header) => {
          const value = resolvePath(row, header.key);
          return escapeCsvField(
            stringifyCsvValue(
              header.display ? header.display(value, row) : value,
            ),
            delimiter,
            escapeFormulas,
          );
        })
        .join(delimiter),
    );
  }

  return lines.join(newline);
}

/**
 * Serializes data table headers and rows to a JSON string, an array with one
 * object per row and one key per column. Like `toCsv`, it skips empty and
 * hidden columns and applies `display`. A missing value is `null`.
 * @template {Record<string, unknown>} Row
 * @param {ReadonlyArray<ToCsvHeader>} headers - The data table headers
 * @param {ReadonlyArray<Row>} rows - The rows to serialize
 * @returns {string} The JSON string
 */
export function toJson(headers, rows) {
  const columns = headers.filter(
    (header) => !header.empty && !header.columnHidden,
  );
  return JSON.stringify(
    rows.map((row) =>
      Object.fromEntries(
        columns.map(({ key, display }) => {
          const value = resolvePath(row, key);
          return [key, (display ? display(value, row) : value) ?? null];
        }),
      ),
    ),
    null,
    2,
  );
}

/**
 * A heading among the rendered rows. It has an `id`, like a row, so the row
 * blocks can iterate both.
 * @template Row
 */
export class RowGroup {
  /**
   * @param {string} id
   * @param {string} name
   */
  constructor(id, name) {
    this.id = id;
    this.name = name;
    /** @type {Row[]} */
    this.rows = [];
  }
}

/**
 * @template {Record<string, unknown>} Row
 * @param {Row} row
 * @param {string | ((row: Row) => string)} groupBy
 */
export function groupNameOf(row, groupBy) {
  const name =
    typeof groupBy === "function" ? groupBy(row) : resolvePath(row, groupBy);
  return String(name ?? "");
}

/**
 * Puts rows in groups. The groups follow the order in which `order` first
 * names them, and rows keep their order in `rows`.
 * @template {Record<string, unknown>} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {string | ((row: Row) => string)} groupBy - A column key, or a function that names the group
 * @param {ReadonlyArray<Row>} order
 * @param {(name: string) => string} idOf - The id for a group's heading
 * @returns {Array<RowGroup<Row>>} Groups with one row or more
 */
export function groupRows(rows, groupBy, order, idOf) {
  /** @type {Map<string, RowGroup<Row>>} */
  const groups = new Map();
  /** @param {Row} row */
  const groupOf = (row) => {
    const name = groupNameOf(row, groupBy);
    let group = groups.get(name);
    if (!group) {
      group = new RowGroup(idOf(name), name);
      groups.set(name, group);
    }
    return group;
  };

  if (order !== rows) order.forEach(groupOf);
  for (const row of rows) groupOf(row).rows.push(row);
  return [...groups.values()].filter((group) => group.rows.length > 0);
}

/**
 * Headings and rows in the order they render. Pages count rows, not
 * headings, and a group that continues on a page repeats its heading.
 * @template Row
 * @param {ReadonlyArray<RowGroup<Row>>} groups
 * @param {ReadonlySet<string>} collapsed - Names of the collapsed groups
 * @param {number} from - Index of the first row
 * @param {number} to - Index after the last row
 * @returns {Array<RowGroup<Row> | Row>}
 */
export function flattenGroups(groups, collapsed, from, to) {
  /** @type {Array<RowGroup<Row> | Row>} */
  const list = [];
  let start = 0;
  for (const group of groups) {
    const rows = group.rows.slice(
      Math.max(0, from - start),
      Math.max(0, to - start),
    );
    start += group.rows.length;
    if (rows.length === 0) continue;
    list.push(group);
    if (collapsed.has(group.name)) continue;
    for (const row of rows) list.push(row);
  }
  return list;
}

/**
 * A column's total. Only numbers count.
 * @template {Record<string, unknown>} Row
 * @param {string} key
 * @param {"sum" | "average" | "min" | "max" | ((rows: ReadonlyArray<Row>) => any)} summary
 * @param {ReadonlyArray<Row>} rows
 * @returns {any} `undefined` when no row has a number
 */
export function summarizeColumn(key, summary, rows) {
  if (typeof summary === "function") return summary(rows);
  let count = 0;
  let sum = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const row of rows) {
    const value = resolvePath(row, key);
    if (typeof value !== "number" || Number.isNaN(value)) continue;
    count += 1;
    sum += value;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  if (count === 0) return undefined;
  if (summary === "average") return sum / count;
  if (summary === "min") return min;
  if (summary === "max") return max;
  return sum;
}
