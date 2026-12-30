// @ts-check
// The groups of a chart that colors by group: their keys, a color for each,
// the rows left when some are hidden, and what is hidden after a press on the
// legend.
import { pinnedColor } from "./page-colors.js";
import { categoricalColors } from "./tokens.js";

/**
 * Keys in the order of the rows. A row with no key, or an empty one, belongs
 * to no group.
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {(row: T, index: number) => unknown} groupOf
 * @returns {string[]}
 */
export function listGroups(rows, groupOf) {
  const keys = new Set(rows.map((row, i) => String(groupOf(row, i) ?? "")));
  keys.delete("");
  return [...keys];
}

/**
 * A color for every key, the hidden ones too, so hiding one leaves the
 * others as they are.
 * @param {ReadonlyArray<string>} keys
 * @param {import("./tokens.d.ts").VizPalette} palette
 * @param {Record<string, import("./tokens.d.ts").VizColor>} pinned
 * @param {(key: string) => string} [labelOf]
 * @returns {Map<string, string>}
 */
export function colorGroups(keys, palette, pinned, labelOf = (key) => key) {
  const assigned = categoricalColors(keys.length, palette);
  return new Map(
    keys.map((key, i) => [
      key,
      /** @type {string} */ (
        pinnedColor(pinned, key, pinnedColor(pinned, labelOf(key), assigned[i]))
      ),
    ]),
  );
}

/**
 * The rows left when groups are hidden. In a tree, a row goes with any row
 * above it.
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {(row: T, index: number) => unknown} groupOf
 * @param {ReadonlySet<string>} hidden
 * @param {{ id: (row: T, index: number) => unknown; parent: (row: T, index: number) => unknown }} [tree]
 * @returns {ReadonlyArray<T>}
 */
export function dropGroups(rows, groupOf, hidden, tree) {
  if (hidden.size === 0) return rows;
  const isHidden = rows.map((row, i) => hidden.has(String(groupOf(row, i))));
  if (!tree) return rows.filter((_, i) => !isHidden[i]);

  const indexOf = new Map(rows.map((row, i) => [String(tree.id(row, i)), i]));
  /** @type {Map<number, boolean>} */
  const known = new Map();
  /**
   * @param {number} i
   * @returns {boolean}
   */
  const isGone = (i) => {
    const before = known.get(i);
    if (before !== undefined) return before;
    // Set first, so a cycle ends.
    known.set(i, isHidden[i]);
    const up = indexOf.get(String(tree.parent(rows[i], i)));
    if (!isHidden[i] && up !== undefined) known.set(i, isGone(up));
    return known.get(i) === true;
  };
  return rows.filter((_, i) => !isGone(i));
}

/**
 * What is hidden after a press on `key`. `isolate` hides all the others, or
 * brings them back. Nothing changes when no group would be left.
 * @param {ReadonlyArray<string>} keys
 * @param {ReadonlyArray<string | number>} hidden
 * @param {string} key
 * @param {boolean} isolate
 * @returns {string[]}
 */
export function nextHidden(keys, hidden, key, isolate) {
  const before = keys.filter((name) => hidden.some((h) => String(h) === name));
  if (isolate) {
    const others = keys.filter((name) => name !== key);
    return before.length === others.length && !before.includes(key)
      ? []
      : others;
  }
  if (before.includes(key)) return before.filter((name) => name !== key);
  return before.length + 1 < keys.length ? [...before, key] : before;
}

/**
 * What a press on `key` hides, and an event for each group that changes.
 * @param {ReadonlyArray<string>} keys
 * @param {ReadonlyArray<string | number>} hidden
 * @param {string} key
 * @param {boolean} isolate
 */
export function toggleHidden(keys, hidden, key, isolate) {
  const before = new Set(hidden.map(String));
  const next = nextHidden(keys, hidden, key, isolate);
  const changes = keys
    .filter((name) => before.has(name) !== next.includes(name))
    .map((name) => ({ series: name, hidden: !before.has(name) }));
  return { hidden: next, changes };
}

/**
 * The branch of every row of a tree: the row just under the top, which gives
 * the rows below it their color. The top is `root`, or the only row without a
 * parent. It has no branch, and neither do rows outside of it. Without one
 * top, each row without a parent is a branch.
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {(row: T, index: number) => unknown} idOf
 * @param {(row: T, index: number) => unknown} parentOf
 * @param {string | number | null | undefined} root
 * @returns {(row: T, index: number) => string}
 */
export function branchAccessor(rows, idOf, parentOf, root) {
  const parents = new Map(
    rows.map((row, i) => [String(idOf(row, i)), String(parentOf(row, i))]),
  );
  const tops = [...parents]
    .filter(([, up]) => !parents.has(up))
    .map(([id]) => id);
  const top =
    root === undefined || root === null
      ? tops.length === 1
        ? tops[0]
        : null
      : String(root);
  /** @type {Map<string, string>} */
  const branches = new Map();
  /**
   * @param {string} id
   * @returns {string}
   */
  const branchOf = (id) => {
    const known = branches.get(id);
    if (known !== undefined) return known;
    // Set first, so a cycle ends.
    branches.set(id, "");
    const up = /** @type {string} */ (parents.get(id));
    const isBranch = top === null ? !parents.has(up) : up === top;
    const branch =
      id === top ? "" : isBranch ? id : parents.has(up) ? branchOf(up) : "";
    branches.set(id, branch);
    return branch;
  };
  return (row, i) => branchOf(String(idOf(row, i)));
}
