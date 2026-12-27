export interface DataTableFilter {
  /** Key of the column; supports nested paths like "contact.company" */
  key: string;
  /**
   * "eq" matches any of the values, and "contains" any text among them, in
   * upper or lower case. "between" includes both of its ends, and an end that
   * is "" has no limit.
   */
  op: "eq" | "contains" | "gte" | "lte" | "between";
  values: ReadonlyArray<string | number | boolean>;
  /** Whether the filter leaves out what it matches */
  negated?: boolean;
}

export interface FilterableHeader {
  key: string;
  matches?:
    ((value: any, filter: DataTableFilter, row: any) => boolean) | undefined;
  getValue?: ((row: any) => unknown) | undefined;
}

/** A way to find something when nothing matches every filter. */
export interface RelaxedFilters {
  /** The one or two filters this leaves out */
  removed: DataTableFilter[];
  /** The filters that stay on */
  filters: DataTableFilter[];
  /** How many rows match the filters that stay */
  count: number;
}

/** What a filter's `op` can be. */
export const FILTER_OPS: ReadonlyArray<string>;

/**
 * Whether a filter has something to match. An empty list, text or range, as
 * from a field without a value, leaves every row. So does an unknown `op`, as
 * from an old address.
 */
export function isFilterActive(filter: DataTableFilter): boolean;

/** A range without a limit on one end, as the filter for its other end. */
export function closeRange(filter: DataTableFilter): DataTableFilter;

/** An active filter as a test of a cell, for a loop over many rows. */
export function cellTest(filter: DataTableFilter): (value: unknown) => boolean;

/** An active filter as a test of a row. */
export function rowTest(
  filter: DataTableFilter,
  headers: ReadonlyArray<FilterableHeader>,
): (row: any) => boolean;

/** The day of an ISO date or time. One with a zone counts on the reader's day. */
export function dayOf(text: string): string;

/** The items of a list, and one blank item for an empty list. */
export function cellsOf(value: unknown): ReadonlyArray<unknown>;

/** A cell's value as a filter holds it. */
export function toFilterValue(cell: unknown): string | number | boolean;

/** Whether a row matches every filter. */
export function matchesFilters(
  row: Record<string, unknown>,
  filters: ReadonlyArray<DataTableFilter>,
  headers?: ReadonlyArray<FilterableHeader>,
): boolean;

/**
 * When no row matches, the filters to leave out so that some do: one, or two
 * when no single one helps. At most three ways, with the fewest rows first.
 * It is empty when a row matches every filter.
 * @example
 * ```js
 * const ways = relaxFilters(rows, headers, filters);
 * // [{ removed: [{ key: "sent", … }], filters: […], count: 2 }]
 * ```
 */
export function relaxFilters(
  rows: ReadonlyArray<any>,
  headers: ReadonlyArray<FilterableHeader>,
  filters: ReadonlyArray<DataTableFilter>,
): RelaxedFilters[];

/**
 * The values of a column, each with the number of rows it has when only the
 * filters of the other columns are on.
 */
export function countValues(
  rows: ReadonlyArray<Record<string, unknown>>,
  key: string,
  filters: ReadonlyArray<DataTableFilter>,
  headers?: ReadonlyArray<FilterableHeader>,
): Array<{ value: string | number | boolean; count: number }>;

/** Give a column one filter in place of those it had, or none. */
export function setColumnFilter(
  filters: ReadonlyArray<DataTableFilter>,
  key: string,
  next: DataTableFilter | null,
): ReadonlyArray<DataTableFilter>;

/** A filter from one value up to another. Either can be blank. */
export function rangeFilter(
  key: string,
  from: string | number | null | undefined,
  to: string | number | null | undefined,
): DataTableFilter | null;
