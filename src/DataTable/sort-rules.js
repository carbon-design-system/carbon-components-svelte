// @ts-check
import { compareValues, resolvePath } from "./data-table-utils.js";

/** @typedef {import("./sort-rules.js").SortRule} SortRule */

/**
 * The texts of the sort directions, by what a column holds.
 * @type {typeof import("./sort-rules.js").SORT_TEXTS}
 */
export const SORT_TEXTS = {
  text: [
    ["ascending", "sortTextAscending"],
    ["descending", "sortTextDescending"],
  ],
  number: [
    ["ascending", "sortNumberAscending"],
    ["descending", "sortNumberDescending"],
  ],
  date: [
    ["ascending", "sortDateAscending"],
    ["descending", "sortDateDescending"],
  ],
};

/**
 * @param {ReadonlyArray<SortRule>} a
 * @param {ReadonlyArray<SortRule>} b
 */
export function sortRulesEqual(a, b) {
  return (
    a.length === b.length &&
    a.every(
      ({ key, direction }, i) =>
        key === b[i].key && direction === b[i].direction,
    )
  );
}

/**
 * The rules after a column gets a direction. A column that has a rule keeps
 * its place. Another one takes the place of all, or goes last with `add`.
 * @template {SortRule} Rule
 * @param {ReadonlyArray<Rule>} rules
 * @param {Rule["key"]} key
 * @param {"none" | "ascending" | "descending"} direction
 * @param {boolean} [add]
 * @returns {ReadonlyArray<Rule>}
 */
export function setSortRule(rules, key, direction, add = false) {
  if (direction === "none") return rules.filter((rule) => rule.key !== key);
  const next = /** @type {Rule} */ ({ key, direction });
  if (rules.some((rule) => rule.key === key)) {
    return rules.map((rule) => (rule.key === key ? next : rule));
  }
  return add ? [...rules, next] : [next];
}

/**
 * Sorts by the first rule. Rows that are equal there go by the next one, and
 * rows that are equal in every rule keep their order.
 * @template {Record<string, unknown>} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {ReadonlyArray<import("./sort-rules.js").ActiveSortRule>} rules
 * @param {((a: any, b: any, context: { key: any; ascending: boolean; row_a: Row; row_b: Row }) => number) | undefined} tableSort
 * @returns {ReadonlyArray<Row>}
 */
export function sortRows(rows, rules, tableSort) {
  if (rules.length === 0) return rows;
  return [...rows].sort((rowA, rowB) => {
    for (const { key, path, ascending, compare } of rules) {
      const a = resolvePath(rowA, path);
      const b = resolvePath(rowB, path);
      let order;
      if (tableSort && !compare) {
        order = tableSort(a, b, { key, ascending, row_a: rowA, row_b: rowB });
        if (!ascending) order = -order;
      } else {
        order = compareValues(a, b, ascending, compare);
      }
      if (order) return order;
    }
    return 0;
  });
}
