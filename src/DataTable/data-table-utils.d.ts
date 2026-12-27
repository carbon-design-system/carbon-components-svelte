/**
 * Lightweight deep equality check optimized for DataTable rows.
 * Compares arrays of row objects by first checking IDs (fast path),
 * then falling back to deep object comparison to handle nested structures.
 */
export function rowsEqual<T>(
  a: ReadonlyArray<T> | null,
  b: ReadonlyArray<T> | null,
): boolean;

/**
 * Returns true if the element's class list indicates the click target
 * is an overflow menu, checkbox, or radio button (row click should be ignored).
 */
export function shouldIgnoreRowClick(target: EventTarget | null): boolean;

/** The keys of a nested path like "contact.company". */
export function splitPath(path: string): ReadonlyArray<string>;

/**
 * Resolves a nested property path in an object.
 * Supports both direct property access and nested paths like "contact.company".
 */
export function resolvePath<T extends Record<string, unknown>>(
  object: T,
  path: string,
): unknown;

/** The given page, or the last one that has rows. */
export function clampPage(
  page: number,
  rowCount: number,
  pageSize: number,
): number;

/**
 * Paginates an array of rows based on page number and page size.
 */
export function getDisplayedRows<Row extends Record<string, unknown>>(
  rows: ReadonlyArray<Row>,
  page: number,
  pageSize: number,
): ReadonlyArray<Row>;

/**
 * Formats header width styles for table headers.
 * Combines width and minWidth into a CSS style string.
 */
export function formatHeaderWidth<
  Header extends {
    width?: string | null | number;
    minWidth?: string | null | number;
    [key: string]: unknown;
  } = {
    width?: string | null | number;
    minWidth?: string | null | number;
    [key: string]: unknown;
  },
>(header: Header): string | undefined;

/**
 * What a column holds, from its first value. An empty column, or one with
 * formatted text, holds numbers when it is aligned to the end.
 */
export function columnType(
  rows: ReadonlyArray<Record<string, unknown>>,
  header: { key: string; kind?: "number"; columnAlign?: "start" | "end" },
): "text" | "number" | "date";

/**
 * A column's name away from its group's heading: "Q1 Plan" for the column
 * "Plan" in the group "Q1".
 */
export function headerText(header: {
  key: unknown;
  value?: unknown;
  group?: string;
}): string;

/**
 * Splits headers into runs of neighbors with the same `group`, so hiding or
 * moving a column can't leave a heading over the wrong columns.
 */
export function groupHeaders<
  Header extends { group?: string; columnPinned?: "start" | "end" },
>(
  headers: ReadonlyArray<Header>,
): Array<{ group: string | undefined; headers: Header[] }>;

/**
 * Compares two values for sorting in a data table.
 * Handles numbers, strings, null/undefined values, and custom sort functions.
 * @returns {number} Negative if a < b (ascending) or a > b (descending), positive if a > b (ascending) or a < b (descending), 0 if equal
 */
export function compareValues<T = unknown>(
  itemA: T,
  itemB: T,
  ascending: boolean,
  customSort?: ((a: T, b: T) => number) | false | undefined,
): number;

export type ToCsvHeader<Row> = {
  /** Column key. Supports nested paths like `"contact.company"`. */
  key: string;
  /** Column label written to the header row. Falls back to `key`. */
  value?: unknown;
  /** Name of the column's group, written before its label. */
  group?: string;
  /** Whether the column renders no data. Empty columns are skipped. */
  empty?: boolean;
  /** Whether the column is hidden. Hidden columns are skipped. */
  columnHidden?: boolean;
  /** Formats the cell value, matching the rendered table. */
  display?: (item: unknown, row: Row) => unknown;
};

export type ToCsvOptions = {
  /**
   * Field delimiter. Set to `"\t"` for TSV or `";"` for locales where
   * Excel expects it.
   * @default ","
   */
  delimiter?: string;
  /**
   * Emit the header row.
   * @default true
   */
  includeHeaders?: boolean;
  /**
   * Prefix a field starting with `=`, `+`, `-`, `@`, tab, or carriage return
   * with a single quote so spreadsheets do not evaluate it as a formula.
   * A negative number, such as `-1200` or `-4.2%`, is left as it is.
   * @default true
   */
  escapeFormulas?: boolean;
  /**
   * Line ending. RFC 4180 specifies `"\r\n"`, which is what Excel expects.
   * @default "\r\n"
   */
  newline?: string;
};

/**
 * Serializes data table headers and rows to a CSV string.
 * Skips empty and hidden columns, resolves nested keys, and applies `display`
 * formatting so the export matches the rendered table.
 */
export function toCsv<Row extends Record<string, unknown>>(
  headers: ReadonlyArray<ToCsvHeader<Row>>,
  rows: ReadonlyArray<Row>,
  options?: ToCsvOptions,
): string;

/**
 * Serializes data table headers and rows to a JSON string, an array with one
 * object per row and one key per column. Like `toCsv`, it skips empty and
 * hidden columns and applies `display`. A missing value is `null`.
 */
export function toJson<Row extends Record<string, unknown>>(
  headers: ReadonlyArray<ToCsvHeader<Row>>,
  rows: ReadonlyArray<Row>,
): string;

/** A heading among the rendered rows. */
export class RowGroup<Row> {
  constructor(id: string, name: string);
  id: string;
  name: string;
  rows: Row[];
}

export function groupNameOf<Row extends Record<string, unknown>>(
  row: Row,
  groupBy: string | ((row: Row) => string),
): string;

/**
 * Puts rows in groups. The groups follow the order in which `order` first
 * names them, and rows keep their order in `rows`.
 */
export function groupRows<Row extends Record<string, unknown>>(
  rows: ReadonlyArray<Row>,
  groupBy: string | ((row: Row) => string),
  order: ReadonlyArray<Row>,
  idOf: (name: string) => string,
): Array<RowGroup<Row>>;

/**
 * Headings and rows in the order they render, for the rows from `from` up
 * to `to`.
 */
export function flattenGroups<Row>(
  groups: ReadonlyArray<RowGroup<Row>>,
  collapsed: ReadonlySet<string>,
  from: number,
  to: number,
): Array<RowGroup<Row> | Row>;

/** A column's total for `rows`. `undefined` when no row has a number. */
export function summarizeColumn<Row extends Record<string, unknown>>(
  key: string,
  summary:
    "sum" | "average" | "min" | "max" | ((rows: ReadonlyArray<Row>) => any),
  rows: ReadonlyArray<Row>,
): any;

type PathDepth = [never, 0, 1, 2, ...0[]];

type Join<K, P> = K extends string | number
  ? P extends string | number
    ? `${K}${"" extends P ? "" : "."}${P}`
    : never
  : never;

/**
 * Drops string/number index signatures so `keyof` is only declared keys.
 * Used for paths on `DataTableRow` and subtypes, whose index signature would
 * otherwise widen `PropertyPath` to plain `string`.
 */
export type KeysWithoutIndexSignature<T> = {
  [
    K in keyof T as string extends K ? never : number extends K ? never : K
  ]: T[K];
};

// For performance, the maximum traversal depth is 3.
export type PropertyPath<T, D extends number = 3> = [D] extends [never]
  ? never
  : T extends object
    ? {
        [K in keyof T]-?: K extends string | number
          ? `${K}` | Join<K, PropertyPath<T[K], PathDepth[D]>>
          : never;
      }[keyof T]
    : "";

/**
 * Like {@link PropertyPath}, but ignores string/number index signatures at
 * each object level so declared keys stay as literal unions (for `DataTableRow` subtypes).
 */
export type PropertyPathIgnoringIndexSignatures<T, D extends number = 3> = [
  D,
] extends [never]
  ? never
  : T extends object
    ? {
        [K in keyof KeysWithoutIndexSignature<T>]-?: K extends string | number
          ? | `${K}`
            | Join<
                K,
                PropertyPathIgnoringIndexSignatures<
                  KeysWithoutIndexSignature<T>[K],
                  PathDepth[D]
                >
              >
          : never;
      }[keyof KeysWithoutIndexSignature<T>]
    : "";

/**
 * Cell value type at a column path (e.g. `"port"` or `"contact.company"`).
 */
export type DataTableValueAtPath<Row, Path extends string> = Row extends object
  ? Path extends keyof Row & string
    ? Row[Path]
    : Path extends `${infer Head}.${infer Rest}`
      ? Head extends keyof Row
        ? DataTableValueAtPath<NonNullable<Row[Head]>, Rest>
        : unknown
      : unknown
  : unknown;

/**
 * Union of cell value types for all column paths on `Row`.
 * Used for default and per-column `sort` comparators.
 *
 * `Row` is unconstrained so generated `DataTableSortValue<Row = DataTableRow>` aliases stay valid;
 * non-object `Row` resolves to `never`.
 */
export type DataTableSortValue<Row> = Row extends object
  ? PropertyPath<Row> extends infer K
    ? K extends string
      ? DataTableValueAtPath<Row, K>
      : never
    : never
  : never;
