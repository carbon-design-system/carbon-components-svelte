import type {
  DataTableNonEmptyHeader,
  DataTableRow,
} from "./DataTable.svelte.js";

export type PivotSummary = "sum" | "average" | "min" | "max" | "count";
export type PivotShare = "row" | "column" | "all";
export type PivotRow = DataTableRow<string>;
export type PivotHeader = DataTableNonEmptyHeader<PivotRow>;

/** A `DataTable` header. Its `value`, the heading, defaults to the key. */
export type PivotRowField = Partial<PivotHeader> & { key: string };

export interface PivotColumnField {
  /** Supports nested paths like "reason.code" */
  key: string;
  /** Writes the heading of a value's column */
  display?: (value: any) => any;
}

type PivotMeasure =
  | { value?: undefined; summary?: "count"; share?: PivotShare }
  | { value: string; summary?: "sum" | "count"; share?: PivotShare }
  | { value: string; summary: "average" | "min" | "max"; share?: undefined };

export type PivotOptions = PivotMeasure & {
  /**
   * The fields whose values are the rows; nested paths like "bank.name" work.
   * With two or more, the first one groups the rows and has no column.
   */
  rows: ReadonlyArray<string | PivotRowField>;
  /** The field whose values are the columns */
  columns: string | PivotColumnField;
  /**
   * Values of `columns` to put first, also without records. The others follow
   * in the order of the records.
   */
  columnOrder?: ReadonlyArray<unknown>;
  /** The number field. Without it, records are counted. */
  value?: string;
  /** Defaults to "sum", or to "count" without `value` */
  summary?: PivotSummary;
  /**
   * Show each cell as a fraction of its row's total, its column's total or
   * the total of all records. The totals stay amounts.
   */
  share?: PivotShare;
  /** How amounts are written. A share is a percentage with one decimal. */
  format?: Intl.NumberFormatOptions;
  /** Heading of the column with each row's total. Defaults to "All" */
  totalText?: string;
  /** Name for the records without a value in a field. Defaults to "None" */
  emptyText?: string;
};

export interface Pivot {
  headers: PivotHeader[];
  rows: PivotRow[];
  /** Names the group of a row. `undefined` with one row field. */
  groupBy: ((row: PivotRow) => string) | undefined;
  /** The total of each number column by header key, for all records */
  totals: Record<string, number | null>;
}

/**
 * Turns records into rows and columns of totals for a `DataTable`: the values
 * of one field become columns, and each pair has one number. A pair without
 * records is `null`, which shows as a dash.
 * @example
 * const { headers, rows, groupBy, totals } = pivot(payments, {
 *   rows: ["bank", "month"],
 *   columns: "reason",
 *   value: "returned",
 * });
 */
export function pivot(
  records: ReadonlyArray<object>,
  options: PivotOptions,
): Pivot;
