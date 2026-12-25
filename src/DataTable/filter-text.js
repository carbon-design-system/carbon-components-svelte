// @ts-check
import { closeRange } from "./column-filters.js";

/**
 * What a filter asks for, as text without the name of its column.
 * @param {import("./column-filters.js").DataTableFilter} filter
 * @param {(value: string | number | boolean) => string} show - Formats one value
 * @param {(id: import("./filter-text.js").FilterTextId, params: import("./filter-text.js").FilterTextParams) => string} translate
 * @param {number} limit - With more values than this, the text names the first and counts the others
 * @returns {string}
 */
export function filterText(filter, show, translate, limit) {
  const { op, values, negated } = closeRange(filter);
  const texts = values.map(show);
  const [from, to = ""] = texts;
  const list =
    texts.length > limit
      ? translate("filterMore", { value: from, count: texts.length - 1 })
      : texts.join(", ");
  const text = {
    eq: () => list,
    contains: () => translate("filterContains", { value: list }),
    gte: () => translate("filterFrom", { from }),
    lte: () => translate("filterUpTo", { to: from }),
    between: () => translate("filterRange", { from, to }),
  }[op]();
  return negated ? translate("filterNot", { value: text }) : text;
}
