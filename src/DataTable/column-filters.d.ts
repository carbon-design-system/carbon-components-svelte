export interface DataTableFilter {
  /** Key of the column; supports nested paths like "contact.company" */
  key: string;
  /**
   * "eq" matches any of the values, and "contains" any text among them, in
   * upper or lower case. "between" includes both of its ends, and an end that
   * is "" has no limit.
   */
  op: "eq" | "contains" | "gte" | "lte" | "between";
  values: ReadonlyArray<string | number>;
  /** Whether the filter leaves out what it matches */
  negated?: boolean;
}

export interface FilterableHeader {
  key: string;
  matches?: (value: any, filter: DataTableFilter, row: any) => boolean;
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

/** Whether a row matches every filter. */
export function matchesFilters(
  row: Record<string, unknown>,
  filters: ReadonlyArray<DataTableFilter>,
  headers?: ReadonlyArray<FilterableHeader>,
): boolean;
