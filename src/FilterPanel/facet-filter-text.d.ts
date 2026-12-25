import type { DataTableFilter } from "../DataTable/column-filters.js";
import type {
  FilterTextId,
  FilterTextParams,
} from "../DataTable/filter-text.js";
import type { Facet } from "./filter-model.js";

export type FacetFilterTextId = FilterTextId | "filterBlank";

/** The function that formats one value of a facet, if it has one. */
export function facetFormat(
  facet: Facet | undefined,
): ((value: unknown) => string) | undefined;

/** What a filter asks for, in the words of its facet and without its name. */
export function facetFilterText(
  filter: DataTableFilter,
  facet: Facet | undefined,
  translate: (id: FacetFilterTextId, params: FilterTextParams) => string,
  limit: number,
): string;
