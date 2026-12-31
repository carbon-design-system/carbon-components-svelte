// @ts-check
import {
  compareValues,
  resolvePath,
  summarizeColumn,
} from "./data-table-utils.js";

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
 * @template Row
 * @typedef {(a: any, b: any, context: { key: any; ascending: boolean; row_a: Row; row_b: Row }) => number} TableComparator
 */

/** @param {unknown} value */
const isMissing = (value) =>
  value === null || value === undefined || value === "" || Number.isNaN(value);

/**
 * Puts a missing value last. The direction of the sort doesn't matter.
 * @param {unknown} a
 * @param {unknown} b
 * @returns {number | undefined} `undefined` when both have a value
 */
function compareMissing(a, b) {
  const missing = isMissing(a);
  if (missing || isMissing(b)) return Number(missing) - Number(isMissing(b));
}

/**
 * @template Row
 * @param {any} a
 * @param {any} b
 * @param {import("./sort-rules.js").ActiveSortRule} rule
 * @param {TableComparator<Row> | undefined} tableSort
 * @param {Row} rowA
 * @param {Row} rowB
 */
function compareBy(a, b, rule, tableSort, rowA, rowB) {
  const { key, ascending, compare, number } = rule;
  if (!tableSort || compare) {
    const missing = number && !compare ? compareMissing(a, b) : undefined;
    return missing ?? compareValues(a, b, ascending, compare);
  }
  const order = tableSort(a, b, { key, ascending, row_a: rowA, row_b: rowB });
  return ascending ? order : -order;
}

/**
 * Sorts by the first rule. Rows that are equal there go by the next one, and
 * rows that are equal in every rule keep their order.
 * @template {Record<string, unknown>} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {ReadonlyArray<import("./sort-rules.js").ActiveSortRule>} rules
 * @param {TableComparator<Row> | undefined} tableSort
 * @returns {ReadonlyArray<Row>}
 */
export function sortRows(rows, rules, tableSort) {
  if (rules.length === 0) return rows;
  return [...rows].sort((rowA, rowB) => {
    for (const rule of rules) {
      const a = resolvePath(rowA, rule.path);
      const b = resolvePath(rowB, rule.path);
      const order = compareBy(a, b, rule, tableSort, rowA, rowB);
      if (order) return order;
    }
    return 0;
  });
}

/**
 * Sorts groups by the rules that apply to a heading: those of the grouped
 * column and of columns with a total. A group without a total goes last in
 * both directions, and groups that are equal in every rule keep their order.
 * @template {Record<string, unknown>} Row
 * @template {{ rows: ReadonlyArray<Row> }} Group
 * @param {ReadonlyArray<Group>} groups
 * @param {ReadonlyArray<import("./sort-rules.js").ActiveSortRule>} rules
 * @param {unknown} groupBy
 * @param {TableComparator<Row> | undefined} tableSort - Gets the first row of each group
 * @returns {ReadonlyArray<Group>}
 */
export function sortGroups(groups, rules, groupBy, tableSort) {
  const groupRules = rules.filter(
    ({ key, summary }) => key === groupBy || summary !== undefined,
  );
  if (groupRules.length === 0) return groups;
  return groups
    .map((group) => ({
      group,
      row: group.rows[0],
      values: groupRules.map(({ key, path, summary }) =>
        key === groupBy || summary === undefined
          ? resolvePath(group.rows[0], path)
          : summarizeColumn(path, summary, group.rows),
      ),
    }))
    .sort((a, b) => {
      for (const [index, rule] of groupRules.entries()) {
        const valueA = a.values[index];
        const valueB = b.values[index];
        const missing =
          rule.key === groupBy ? undefined : compareMissing(valueA, valueB);
        const order =
          missing ?? compareBy(valueA, valueB, rule, tableSort, a.row, b.row);
        if (order) return order;
      }
      return 0;
    })
    .map(({ group }) => group);
}
