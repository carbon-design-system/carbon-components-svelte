// @ts-check
// A tree out of rows that each name their parent, without what is folded away.

/**
 * Nodes in reading order, each before what is under it. A row whose parent
 * isn't in the data is at the top, and so is one that would make a cycle. A
 * repeated id keeps its first row.
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./fold-tree.d.ts").FoldOptions<T>} options
 * @returns {ReadonlyArray<import("./fold-tree.d.ts").FoldNode<T>>}
 */
export function foldTree(rows, { id, parent, collapsed }) {
  const closed = new Set([...collapsed].map(String));
  /** @type {Map<string, import("./fold-tree.d.ts").FoldNode<T>>} */
  const byId = new Map();
  rows.forEach((row, index) => {
    const key = String(id(row, index));
    if (byId.has(key)) return;
    byId.set(key, {
      id: key,
      row,
      index,
      parent: null,
      children: [],
      depth: 0,
      count: 0,
      isFolded: false,
    });
  });

  /** @type {import("./fold-tree.d.ts").FoldNode<T>[]} */
  const tops = [];
  for (const node of byId.values()) {
    const up = byId.get(String(parent(node.row, node.index)));
    let top = up;
    while (top?.parent && top !== node) top = top.parent;
    if (!up || top === node) {
      tops.push(node);
      continue;
    }
    node.parent = up;
    up.children.push(node);
  }

  // Without recursion, so a deep chain can't overflow the stack.
  /** @type {import("./fold-tree.d.ts").FoldNode<T>[]} */
  const seen = [];
  const rest = tops.reverse();
  for (let node = rest.pop(); node; node = rest.pop()) {
    node.depth = node.parent ? node.parent.depth + 1 : 0;
    node.count = node.children.length;
    node.isFolded = node.count > 0 && closed.has(node.id);
    if (node.isFolded) node.children = [];
    for (let i = node.children.length - 1; i >= 0; i--)
      rest.push(node.children[i]);
    seen.push(node);
  }
  return seen;
}

/**
 * What a key does in a tree that grows to the right: go to a node, fold or
 * unfold the one it is at, or nothing.
 * @param {string} key
 * @param {ReadonlyArray<{ id: string; parentId: string | null; count: number; isFolded: boolean }>} nodes
 * @param {number} at The index of the current node, or -1.
 * @returns {{ to: number } | "fold" | null}
 */
export function treeKey(key, nodes, at) {
  const node = nodes[at];
  if (key === "ArrowRight") {
    if (!node) return { to: 0 };
    if (node.isFolded) return "fold";
    return { to: node.count > 0 ? at + 1 : at };
  }
  if (key === "ArrowLeft") {
    if (!node) return { to: 0 };
    if (node.count > 0 && !node.isFolded) return "fold";
    const up = nodes.findIndex(({ id }) => id === node.parentId);
    return { to: up < 0 ? at : up };
  }
  return null;
}
