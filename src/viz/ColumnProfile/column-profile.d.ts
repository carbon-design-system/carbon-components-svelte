import type {
  DataTableFilter,
  FilterableHeader,
} from "../../DataTable/column-filters.js";

export interface ColumnProfileBar {
  /** What a pick of the bar filters the column by. */
  filter: DataTableFilter;
  /** How many of all rows match the filter. */
  total: number;
  /** How many of them the filters of the other columns leave. */
  count?: number;
  /** The edges to name a range of numbers by, when they differ from the filter's. */
  range?: [from: number, to: number];
  /** How many values the bar has, when it stands for the less common ones. */
  others?: number;
}

/** What a column holds. */
export interface ColumnProfileData {
  type: "number" | "date" | "text";
  /** Number of rows. */
  total: number;
  /** Number of rows without a value. */
  missing: number;
  /** Number of different values. */
  distinct: number;
  /** The lowest and highest number, or the first and last day as `YYYY-MM-DD`. */
  extent?: [from: number, to: number] | [from: string, to: string];
  /** None when every value is different. The last one can be for `[""]`, the rows without a value. */
  bars: ColumnProfileBar[];
}

/** What a column holds, and the rows of each bar. */
export function profileColumn<Row>(
  rows: ReadonlyArray<Row>,
  header: FilterableHeader,
): { data: ColumnProfileData; members: Row[][] };

/** How many rows of each bar the filters of the other columns leave. */
export function countLeft<Row>(
  rows: ReadonlyArray<Row>,
  members: ReadonlyArray<ReadonlyArray<Row>>,
  key: string,
  filters: ReadonlyArray<DataTableFilter>,
  headers: ReadonlyArray<FilterableHeader>,
): number[];

/** Whether two filters ask for the same. A value from a URL is text. */
export function isSameFilter(a: DataTableFilter, b: DataTableFilter): boolean;
