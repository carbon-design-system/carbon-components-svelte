// @ts-check
// The nodes that an icicle or a sunburst draws: each with its color and the
// names above it.
import { toAccessor } from "./accessor.js";
import {
  branchAccessor,
  colorGroups,
  dropGroups,
  listGroups,
} from "./group-legend.js";
import { partition } from "./partition.js";

/**
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./tree-parts.d.ts").TreeOptions<T>} options
 * @returns {import("./tree-parts.d.ts").TreeParts<T>}
 */
export function treeParts(rows, options) {
  const { group, hidden, palette, pinned, root, sort, maxDepth } = options;
  const id = toAccessor(options.id);
  const parent = toAccessor(options.parent);
  const label = toAccessor(options.label ?? options.id);
  const keyOf =
    group === undefined
      ? branchAccessor(rows, id, parent, root)
      : toAccessor(group);
  const names = new Map(
    rows.map((row, i) => [String(id(row, i)), String(label(row, i))]),
  );
  const nameOf = (/** @type {string} */ key) =>
    group === undefined ? (names.get(key) ?? key) : key;
  const allKeys = listGroups(rows, keyOf);
  const colors = colorGroups(allKeys, palette, pinned, nameOf);
  const layout = {
    id,
    parent,
    value: toAccessor(options.value),
    label,
    sort,
    root: root ?? undefined,
    maxDepth,
  };
  const tree = partition(
    dropGroups(rows, keyOf, hidden, { id, parent }),
    layout,
  );
  const drawn = tree.nodes.filter((node) => node.value > 0);
  // A group too deep to be drawn isn't listed. One that is gone with a hidden
  // one is, as a legend that loses its names can't bring them back.
  const isWhole = hidden.size === 0;
  const listed =
    options.listed ??
    new Set(
      (isWhole ? drawn : partition(rows, layout).nodes)
        .filter((node) => node.value > 0 && !node.ancestor)
        .map((node) => String(keyOf(node.datum, node.index) ?? "")),
    );
  const keys = allKeys.filter((key) => listed.has(key));
  // Of all rows, as hiding one of two doesn't put the other above it all.
  const isAlone =
    rows.filter((row, i) => !names.has(String(parent(row, i)))).length === 1;

  /** @type {Map<string, { path: ReadonlyArray<string>; keys: ReadonlySet<string> }>} */
  const above = new Map();
  /** @type {Map<string, number>} */
  const sums = new Map();
  // A node comes after the ones above it.
  const nodes = drawn.map((node) => {
    const { x0, x1, children: _children, ancestor: isAbove, ...item } = node;
    const key = String(keyOf(node.datum, node.index) ?? "");
    const up = above.get(node.parent ?? "");
    // One node at the top is above them all, so it names nothing.
    const isTop = up === undefined && isAlone;
    above.set(node.id, {
      path: isTop ? [] : [...(up?.path ?? []), node.label],
      keys: new Set([...(up?.keys ?? []), key]),
    });
    // What is inside of a part of the same group is in its value.
    if (!isAbove && !up?.keys.has(key))
      sums.set(key, (sums.get(key) ?? 0) + node.value);
    return {
      item,
      x0,
      x1,
      isAbove,
      key,
      color: colors.get(key),
      path: up?.path ?? [],
    };
  });

  return {
    total: tree.total,
    depth: tree.depth,
    ancestors: tree.ancestors,
    isAlone,
    hasTop: isAlone || names.has(String(root)),
    nodes,
    keys,
    groups: keys.map((key) => ({
      key,
      label: nameOf(key),
      color: colors.get(key) ?? "",
      hidden: hidden.has(key),
      amount: sums.get(key),
    })),
  };
}

/**
 * The largest child of the node the chart starts from.
 * @template T
 * @param {import("./tree-parts.d.ts").TreeParts<T>} tree
 * @returns {import("./partition.d.ts").PartitionItem<T> | undefined}
 */
export function largestPart({ nodes, ancestors }) {
  const at = (/** @type {number} */ depth) =>
    nodes.filter(({ item }) => item.depth === depth).map(({ item }) => item);
  const tops = at(ancestors);
  const branches = tops.length === 1 ? at(ancestors + 1) : tops;
  return branches.reduce(
    (most, item) => (most && most.value >= item.value ? most : item),
    branches[0],
  );
}
