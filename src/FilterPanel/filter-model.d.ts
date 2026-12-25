import type { DataTableFilter } from "../DataTable/column-filters.js";

export type FilterValue = DataTableFilter["values"][number];

export interface FacetOption {
  value: FilterValue;
  /** Defaults to the value */
  label?: string | undefined;
  /** The options below one of a `"tree"`. It then stands for all of them, and records have the values of the lowest ones */
  children?: ReadonlyArray<FacetOption> | undefined;
}

export interface FacetBase {
  /** The `key` of its filters, and the record's property; supports nested paths like "bank.country" */
  key: string;
  /** Name of the group */
  label: string;
  /** Read the value from a record in another way than by its key */
  getValue?: ((record: any) => unknown) | undefined;
  /** Whether the group is on the page. One with a filter always is */
  showWhen?: ((filters: ReadonlyArray<DataTableFilter>) => boolean) | undefined;
}

export interface ListFacet extends FacetBase {
  /** Check boxes, or radio buttons when only one value can be on */
  type: "list" | "radio";
  options?: ReadonlyArray<FacetOption> | undefined;
  /** Whether a record needs `"any"` of the checked values, the default, or `"all"`, for records with several */
  match?: "any" | "all" | undefined;
}

export interface TreeFacet extends FacetBase {
  type: "tree";
  options: ReadonlyArray<FacetOption>;
}

export interface NumberFacet extends FacetBase {
  type: "number";
  /** Where each bar begins, and the end of the last. Without it, there are no bars. The last one also counts what is above */
  edges?: ReadonlyArray<number> | undefined;
  /** Text of a number in a tag and below the bars */
  format?: ((value: number) => string) | undefined;
}

export interface DateFacet extends FacetBase {
  type: "date";
  /** First day to choose, such as "2026-12-01" */
  min?: string | undefined;
  /** Last day to choose */
  max?: string | undefined;
  /** Text of a day in a tag, from one such as "2026-12-01" */
  format?: ((value: string) => string) | undefined;
}

export type Facet = ListFacet | TreeFacet | NumberFacet | DateFacet;

/** Numbers of records by facet key, then by option value or by the start of a bar */
export type FacetCounts = Record<string, Record<string, number>>;

/** Texts of one group in the panel */
export type FacetTextId =
  | "clear"
  | "clearFacet"
  | "findOption"
  | "noOptions"
  | "showAll"
  | "showFewer"
  | "anyValue"
  | "blankValue"
  | "rangeFrom"
  | "rangeTo"
  | "mostResults"
  | "noResults";

export interface FacetTextParams {
  name?: string;
  search?: string;
  count?: number;
  from?: string;
  to?: string;
}

/** The facets as written, with each `type` kept as its literal. */
export function defineFacets<const F extends ReadonlyArray<Facet>>(
  facets: F,
): F;

/**
 * The records that match every filter. A filter without a facet reads the
 * record's own property.
 */
export function filterRecords<T>(
  records: ReadonlyArray<T>,
  facets: ReadonlyArray<Facet>,
  filters: ReadonlyArray<DataTableFilter>,
): T[];

/** The values of an option: its own, or those of the options below it. */
export function optionValues(option: FacetOption): ReadonlyArray<FilterValue>;

/**
 * How many records match, and how many each option has with the filters of
 * the other facets on.
 */
export function facetCounts(
  records: ReadonlyArray<any>,
  facets: ReadonlyArray<Facet>,
  filters: ReadonlyArray<DataTableFilter>,
): { total: number; counts: FacetCounts };

/**
 * The facets, with `options` read from the records where a `"list"` or
 * `"radio"` facet has none: the most common value first.
 */
export function deriveFacetOptions(
  records: ReadonlyArray<any>,
  facets: ReadonlyArray<Facet>,
): Facet[];

/**
 * The filters of a facet that its controls can show, and the others: one that
 * is negated, for example.
 */
export function splitFilters(
  facet: Facet,
  filters: ReadonlyArray<DataTableFilter>,
): { editable: DataTableFilter[]; locked: DataTableFilter[] };

/** Both ends of the filters of a range, blank without a limit. */
export function rangeOf(
  filters: ReadonlyArray<DataTableFilter>,
): [from: FilterValue, to: FilterValue];

/** The filters with those of one key replaced, in their place. */
export function replaceFilters(
  filters: ReadonlyArray<DataTableFilter>,
  key: string,
  next: ReadonlyArray<DataTableFilter>,
): ReadonlyArray<DataTableFilter>;

export function optionLabel(option: FacetOption): string;

/**
 * The options of a facet that `values` choose. In a tree, an option stands
 * for all below it. A value that no option has keeps its own text.
 */
export function chosenOptions(
  options: ReadonlyArray<FacetOption>,
  values: ReadonlyArray<FilterValue>,
): Array<{ label: string; values: ReadonlyArray<FilterValue> }>;

/**
 * The filters as query parameters: `status=open&status=held`,
 * `amount=10..50`, `amount=10..`, `-status=draft` for a negated one and
 * `sender.contains=ltd`. Filters without a facet are left out.
 */
export function filtersToSearchParams(
  facets: ReadonlyArray<Facet>,
  filters: ReadonlyArray<DataTableFilter>,
  options?: { prefix?: string | undefined },
): URLSearchParams;

/**
 * The filters in query parameters. It reads only the names of the facets. A
 * value that no option has is kept, so people see it and can remove it.
 */
export function filtersFromSearchParams(
  facets: ReadonlyArray<Facet>,
  params: URLSearchParams | string,
  options?: { prefix?: string | undefined },
): DataTableFilter[];
