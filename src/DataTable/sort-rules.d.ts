export type SortRule = {
  key: string;
  direction: "ascending" | "descending";
};

/** The sort of a table, for the parts that change it. */
export type TableSort = {
  rules: ReadonlyArray<SortRule>;
  /** Whether more than one column can sort. */
  multiple: boolean;
  headers: ReadonlyArray<import("./DataTable.svelte.js").DataTableHeader<any>>;
  sortsAlways: (
    header: import("./DataTable.svelte.js").DataTableHeader<any>,
  ) => boolean;
  isSortable: (
    header: import("./DataTable.svelte.js").DataTableHeader<any>,
  ) => boolean;
};

/** A rule for a column that can sort. */
export type ActiveSortRule = {
  key: string;
  path: string;
  direction: "ascending" | "descending";
  ascending: boolean;
  /** The column's own comparator. */
  compare?: (a: any, b: any) => number;
};

export type SortTextId =
  | "sortTextAscending"
  | "sortTextDescending"
  | "sortNumberAscending"
  | "sortNumberDescending"
  | "sortDateAscending"
  | "sortDateDescending";

export const SORT_TEXTS: Record<
  "text" | "number" | "date",
  ReadonlyArray<readonly ["ascending" | "descending", SortTextId]>
>;

export function sortRulesEqual(
  a: ReadonlyArray<SortRule>,
  b: ReadonlyArray<SortRule>,
): boolean;

export function setSortRule<Rule extends SortRule>(
  rules: ReadonlyArray<Rule>,
  key: Rule["key"],
  direction: "none" | "ascending" | "descending",
  add?: boolean,
): ReadonlyArray<Rule>;

export function sortRows<Row extends Record<string, unknown>>(
  rows: ReadonlyArray<Row>,
  rules: ReadonlyArray<ActiveSortRule>,
  tableSort?: (
    a: any,
    b: any,
    context: { key: any; ascending: boolean; row_a: Row; row_b: Row },
  ) => number,
): ReadonlyArray<Row>;
