// @ts-check
import { facetWords, formatText, parseText } from "./token-text.js";

/**
 * The filters and the other words in a text such as `status:held printer`.
 * @param {ReadonlyArray<import("../FilterPanel/filter-model.js").Facet>} facets
 * @param {string} text
 * @param {{ now?: Date }} [options] - `now` is what `@today` goes by
 */
export function filtersFromText(facets, text, { now } = {}) {
  const { filters, query } = parseText(text, facetWords(facets), now);
  return { filters, query };
}

/**
 * The filters as text, with the other words after them. It leaves out a
 * filter without a facet.
 * @param {ReadonlyArray<import("../FilterPanel/filter-model.js").Facet>} facets
 * @param {ReadonlyArray<import("../DataTable/column-filters.js").DataTableFilter>} filters
 * @param {string} [query]
 */
export function filtersToText(facets, filters, query) {
  return formatText(facetWords(facets), filters, query);
}
