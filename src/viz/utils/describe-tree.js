// @ts-check
// What a screen reader hears about a chart of a tree.

/** The words of `TreeChart`, so an app can translate them. */
export const TREE_WORDS = {
  /** @param {number} count @param {number} levels @param {string} [locale] */
  size: (count, levels, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "name" : "names"} in ${levels.toLocaleString(locale)} ${levels === 1 ? "level" : "levels"}.`,
  /** @param {string} names */
  top: (names) => `At the top: ${names}.`,
  /** @param {number} level */
  level: (level) => `level ${level}`,
  expanded: "expanded",
  collapsed: "collapsed",
  selected: "selected",
};

/** The words of `OrgChart`. */
export const ORG_WORDS = {
  ...TREE_WORDS,
  /** @param {string} name */
  reportsTo: (name) => `reports to ${name}`,
  /** @param {number} count @param {string} [locale] */
  reports: (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "report" : "reports"}`,
};

/**
 * How large a tree is, and that with what is at the top.
 * @template T
 * @param {ReadonlyArray<import("./fold-tree.d.ts").FoldNode<T>>} nodes All of them, folded away or not.
 * @param {(node: import("./fold-tree.d.ts").FoldNode<T>) => string} nameOf
 * @param {import("./describe-tree.d.ts").TreeWords} words
 * @param {string} [locale]
 */
export function describeTree(nodes, nameOf, words, locale) {
  const levels = nodes.reduce((most, node) => Math.max(most, node.depth), -1);
  const tops = nodes.filter((node) => node.depth === 0).map(nameOf);
  const size = words.size(nodes.length, levels + 1, locale);
  return { size, summary: `${size} ${words.top(tops.join(", "))}` };
}
