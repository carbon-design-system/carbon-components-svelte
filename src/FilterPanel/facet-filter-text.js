// @ts-check
import { filterText } from "../DataTable/filter-text.js";
import { chosenOptions } from "./filter-model.js";

/**
 * The function that formats one value of a facet, if it has one.
 * @param {import("./filter-model.js").Facet | undefined} facet
 */
export const facetFormat = (facet) =>
  facet && "format" in facet
    ? /** @type {((value: unknown) => string) | undefined} */ (facet.format)
    : undefined;

/**
 * What a filter asks for, in the words of its facet and without its name.
 * @param {import("../DataTable/column-filters.js").DataTableFilter} filter
 * @param {import("./filter-model.js").Facet | undefined} facet
 * @param {(id: import("./facet-filter-text.js").FacetFilterTextId, params: import("../DataTable/filter-text.js").FilterTextParams) => string} translate
 * @param {number} limit - With more values than this, the text names the first and counts the others
 * @returns {string}
 */
export function facetFilterText(filter, facet, translate, limit) {
  const format = facetFormat(facet);
  if (filter.op !== "eq" || format) {
    const show = filter.op === "contains" ? String : (format ?? String);
    return filterText(filter, show, translate, limit);
  }
  const options = facet && "options" in facet ? facet.options : undefined;
  const values = chosenOptions(options ?? [], filter.values).map(
    ({ label }) => label || translate("filterBlank", {}),
  );
  return filterText({ ...filter, values }, String, translate, limit);
}
