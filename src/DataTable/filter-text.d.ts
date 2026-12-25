import type { DataTableFilter } from "./column-filters.js";

export type FilterTextId =
  | "filterContains"
  | "filterFrom"
  | "filterUpTo"
  | "filterRange"
  | "filterMore"
  | "filterNot";

export interface FilterTextParams {
  value?: string;
  from?: string;
  to?: string;
  count?: number;
}

/** What a filter asks for, as text without the name of its column. */
export function filterText(
  filter: DataTableFilter,
  show: (value: string | number | boolean) => string,
  translate: (id: FilterTextId, params: FilterTextParams) => string,
  limit: number,
): string;
