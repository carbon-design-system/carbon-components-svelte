import type { DataTableFilter } from "../DataTable/column-filters.js";
import type { Facet } from "../FilterPanel/filter-model.js";

/**
 * The filters and the other words in a text such as `status:held printer`. A
 * part that isn't understood is left out.
 */
export function filtersFromText(
  facets: ReadonlyArray<Facet>,
  text: string,
  options?: {
    /** What `@today` goes by */
    now?: Date;
  },
): { filters: DataTableFilter[]; query: string };

/**
 * The filters as text, with the other words after them. It leaves out a
 * filter without a facet.
 */
export function filtersToText(
  facets: ReadonlyArray<Facet>,
  filters: ReadonlyArray<DataTableFilter>,
  query?: string,
): string;
