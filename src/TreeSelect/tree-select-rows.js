// @ts-check
/**
 * Pure helpers behind `TreeSelect`: the menu is a flat array of visible rows
 * (so a window, a highlight index and type-ahead are all array math), built
 * from the nested `nodes` the consumer supplies.
 */

/**
 * @typedef {string | number} TreeSelectNodeId
 */

/**
 * @typedef {Object} TreeSelectBaseNode
 * @property {TreeSelectNodeId} id
 * @property {boolean} [disabled]
 * @property {boolean} [hasChildren]
 * @property {TreeSelectBaseNode[]} [nodes]
 */

/**
 * @template {{ id: TreeSelectNodeId; disabled?: boolean; hasChildren?: boolean; nodes?: T[] }} T
 * @typedef {Object} TreeSelectRow
 * @property {T} node
 * @property {number} depth - Zero-based nesting depth
 * @property {TreeSelectNodeId | null} parentId
 * @property {number} posInSet - One-based position among siblings
 * @property {number} setSize - Number of siblings
 * @property {boolean} expandable - Has loaded children, or is a lazy parent
 * @property {boolean} expanded
 * @property {boolean} [whole] - Stands for its whole branch, first in the branch's column
 */

/**
 * @template {{ id: TreeSelectNodeId; disabled?: boolean; hasChildren?: boolean; nodes?: T[] }} T
 * @typedef {{ parent: T | null, rows: Array<TreeSelectRow<T>> }} TreeSelectColumn
 */

/**
 * @typedef {{ checked: number, total: number, complete: boolean }} LeafCount
 */

/**
 * Id lookups for the whole tree.
 *
 * `ordinalById` numbers nodes in document order. A DOM id built from a node
 * id breaks `aria-activedescendant` when the id holds a space, so rows are
 * addressed by ordinal instead.
 *
 * @template {{ id: TreeSelectNodeId; disabled?: boolean; hasChildren?: boolean; nodes?: T[] }} T
 * @param {ReadonlyArray<T>} nodes
 * @returns {{
 *   byId: Map<TreeSelectNodeId, T>,
 *   parentById: Map<TreeSelectNodeId, TreeSelectNodeId | null>,
 *   ordinalById: Map<TreeSelectNodeId, number>,
 * }}
 */
export function indexTree(nodes) {
  /** @type {Map<TreeSelectNodeId, T>} */
  const byId = new Map();
  /** @type {Map<TreeSelectNodeId, TreeSelectNodeId | null>} */
  const parentById = new Map();
  /** @type {Map<TreeSelectNodeId, number>} */
  const ordinalById = new Map();

  /** @type {Array<{ list: ReadonlyArray<T>; index: number; parentId: TreeSelectNodeId | null }>} */
  const stack = [{ list: nodes, index: 0, parentId: null }];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.index >= frame.list.length) {
      stack.pop();
      continue;
    }
    const node = frame.list[frame.index++];
    byId.set(node.id, node);
    parentById.set(node.id, frame.parentId);
    ordinalById.set(node.id, ordinalById.size);
    if (Array.isArray(node.nodes) && node.nodes.length > 0) {
      stack.push({
        list: node.nodes,
        index: 0,
        parentId: node.id,
      });
    }
  }

  return { byId, parentById, ordinalById };
}

/**
 * Ids from a root down to the parent of `nodeId`.
 *
 * @param {TreeSelectNodeId} nodeId
 * @param {{ parentById: ReadonlyMap<TreeSelectNodeId, TreeSelectNodeId | null> }} index
 * @returns {Array<TreeSelectNodeId>}
 */
export function ancestorIds(nodeId, index) {
  /** @type {Array<TreeSelectNodeId>} */
  const ancestors = [];
  let parentId = index.parentById.get(nodeId);
  while (parentId != null) {
    ancestors.unshift(parentId);
    parentId = index.parentById.get(parentId);
  }
  return ancestors;
}

/**
 * How many nodes without children are checked, for each branch and in all. A
 * disabled node counts only when it is checked, since checking its branch
 * leaves it out. A branch isn't `complete` while a node in it has not loaded.
 *
 * @param {ReadonlyArray<TreeSelectBaseNode>} nodes
 * @param {ReadonlySet<TreeSelectNodeId>} checkedIds
 * @returns {{ checked: number, byId: Map<TreeSelectNodeId, LeafCount> }}
 */
export function countLeaves(nodes, checkedIds) {
  /** @type {Map<TreeSelectNodeId, LeafCount>} */
  const byId = new Map();

  /**
   * @param {ReadonlyArray<TreeSelectBaseNode>} list
   * @returns {LeafCount}
   */
  function count(list) {
    const sum = { checked: 0, total: 0, complete: true };
    for (const node of list) {
      if (node.nodes && node.nodes.length > 0) {
        const branch = count(node.nodes);
        byId.set(node.id, branch);
        sum.checked += branch.checked;
        sum.total += branch.total;
        sum.complete &&= branch.complete;
        continue;
      }
      const checked = checkedIds.has(node.id);
      if (checked) sum.checked++;
      if (checked || !node.disabled) sum.total++;
      if (isUnloaded(node)) sum.complete = false;
    }
    return sum;
  }

  return { checked: count(nodes).checked, byId };
}

/**
 * Rows for a list without levels, such as the nodes a search found.
 *
 * @template {{ id: TreeSelectNodeId; disabled?: boolean; hasChildren?: boolean; nodes?: T[] }} T
 * @param {ReadonlyArray<T>} nodes
 * @returns {Array<TreeSelectRow<T>>}
 */
export function flatRows(nodes) {
  return nodes.map((node, index) => ({
    node,
    depth: 0,
    parentId: null,
    posInSet: index + 1,
    setSize: nodes.length,
    expandable: false,
    expanded: false,
  }));
}

/**
 * The rows the menu shows: every node whose ancestors are all expanded, in
 * document order. Rebuilt when the tree or the expansion changes, never for
 * a check.
 *
 * @template {{ id: TreeSelectNodeId; disabled?: boolean; hasChildren?: boolean; nodes?: T[] }} T
 * @param {ReadonlyArray<T>} nodes
 * @param {ReadonlySet<TreeSelectNodeId>} expanded
 * @returns {Array<TreeSelectRow<T>>}
 */
export function flattenVisible(nodes, expanded) {
  /** @type {Array<TreeSelectRow<T>>} */
  const rows = [];
  /** @type {Array<{ list: ReadonlyArray<T>; index: number; depth: number; parentId: TreeSelectNodeId | null }>} */
  const stack = [{ list: nodes, index: 0, depth: 0, parentId: null }];

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.index >= frame.list.length) {
      stack.pop();
      continue;
    }
    const position = frame.index++;
    const node = frame.list[position];
    const children = node.nodes;
    const loaded = Array.isArray(children) && children.length > 0;
    const expandable = loaded || node.hasChildren === true;
    rows.push({
      node,
      depth: frame.depth,
      parentId: frame.parentId,
      posInSet: position + 1,
      setSize: frame.list.length,
      expandable,
      expanded: expandable && expanded.has(node.id),
    });
    if (loaded && expanded.has(node.id)) {
      stack.push({
        list: children,
        index: 0,
        depth: frame.depth + 1,
        parentId: node.id,
      });
    }
  }

  return rows;
}

/**
 * The columns the menu shows: the top of the tree, and one for each open
 * branch below it. One branch is open per level. With several expanded, it is
 * the one on the way to the selected node, or else the first.
 *
 * @template {{ id: TreeSelectNodeId; disabled?: boolean; hasChildren?: boolean; nodes?: T[] }} T
 * @param {ReadonlyArray<T>} nodes
 * @param {ReadonlySet<TreeSelectNodeId>} expanded
 * @param {{ way: ReadonlyArray<TreeSelectNodeId>, whole: boolean }} options `way`
 *   leads to the selected node. With `whole`, a branch's column starts with a
 *   row for the branch itself, so a branch that has not loaded has one too.
 * @returns {{ columns: Array<TreeSelectColumn<T>>, openIds: Array<TreeSelectNodeId> }}
 */
export function columnsOf(nodes, expanded, { way, whole }) {
  /** @type {Array<TreeSelectColumn<T>>} */
  const columns = [];
  /** @type {Array<TreeSelectNodeId>} */
  const openIds = [];
  /** @type {T | null} */
  let parent = null;
  let list = nodes;

  while (true) {
    const depth = columns.length;
    const open = list.filter((node) => canOpen(node) && expanded.has(node.id));
    const next = open.find((node) => node.id === way[depth]) ?? open[0];
    const extra = parent && whole ? 1 : 0;
    const base = {
      depth,
      parentId: parent?.id ?? null,
      setSize: list.length + extra,
    };
    /** @type {Array<TreeSelectRow<T>>} */
    const rows = list.map((node, index) => ({
      ...base,
      node,
      posInSet: index + 1 + extra,
      expandable: canOpen(node),
      expanded: node === next,
    }));
    if (parent && whole) {
      rows.unshift({
        ...base,
        node: parent,
        posInSet: 1,
        expandable: false,
        expanded: false,
        whole: true,
      });
    }
    if (parent && rows.length === 0) break;
    columns.push({ parent, rows });
    if (!next) break;
    openIds.push(next.id);
    parent = next;
    list = next.nodes ?? [];
  }

  return { columns, openIds };
}

/**
 * @param {TreeSelectBaseNode} node
 * @returns {boolean}
 */
function canOpen(node) {
  return (node.nodes?.length ?? 0) > 0 || node.hasChildren === true;
}

/**
 * The place of a node's row, or of the row of its whole branch when there is
 * one. -1 without either.
 *
 * @param {ReadonlyArray<TreeSelectRow<any>>} rows
 * @param {TreeSelectNodeId | undefined} nodeId
 * @returns {number}
 */
export function selectedRowIndex(rows, nodeId) {
  const whole = rows.findIndex((row) => row.whole && row.node.id === nodeId);
  return whole > -1 ? whole : rows.findIndex((row) => row.node.id === nodeId);
}

/**
 * Overlay lazily loaded children onto the consumer's tree without mutating
 * it. A node that already carries `nodes` keeps them. Returns `nodes`
 * itself when nothing has loaded, so an unrelated update costs nothing.
 *
 * @template {{ id: TreeSelectNodeId; disabled?: boolean; hasChildren?: boolean; nodes?: T[] }} T
 * @param {ReadonlyArray<T>} nodes
 * @param {ReadonlyMap<TreeSelectNodeId, ReadonlyArray<T>>} loaded
 * @returns {ReadonlyArray<T>}
 */
export function withLoadedChildren(nodes, loaded) {
  if (loaded.size === 0) return nodes;

  /**
   * @param {ReadonlyArray<T>} list
   * @returns {ReadonlyArray<T>}
   */
  function overlay(list) {
    let changed = false;
    const next = list.map((node) => {
      const own = Array.isArray(node.nodes) && node.nodes.length > 0;
      const fetched = own ? undefined : loaded.get(node.id);
      const children =
        fetched ?? /** @type {ReadonlyArray<T> | undefined} */ (node.nodes);
      if (!children || children.length === 0) {
        if (!fetched) return node;
        changed = true;
        return { ...node, nodes: [], hasChildren: false };
      }
      const nextChildren = overlay(children);
      if (nextChildren === children && !fetched) return node;
      changed = true;
      return { ...node, nodes: [...nextChildren] };
    });
    return changed ? next : list;
  }

  return overlay(nodes);
}

/**
 * Which checked ids the field reports: as tags or text, and as form values.
 *
 * - `"all"`: every checked id.
 * - `"parent"`: the topmost checked node of each subtree, so a fully
 *   checked branch reads as one entry.
 * - `"leaf"`: only checked nodes without loaded children.
 *
 * @param {ReadonlyArray<TreeSelectNodeId>} checkedIds
 * @param {"all" | "parent" | "leaf"} strategy
 * @param {{
 *   byId: ReadonlyMap<TreeSelectNodeId, TreeSelectBaseNode>,
 *   parentById: ReadonlyMap<TreeSelectNodeId, TreeSelectNodeId | null>,
 * }} index
 * @returns {Array<TreeSelectNodeId>}
 */
export function shownCheckedIds(checkedIds, strategy, index) {
  if (strategy === "all") return [...checkedIds];
  if (strategy === "leaf") {
    return checkedIds.filter((id) => {
      const node = index.byId.get(id);
      return !(node && Array.isArray(node.nodes) && node.nodes.length > 0);
    });
  }
  const checked = new Set(checkedIds);
  return checkedIds.filter((id) => {
    const parentId = index.parentById.get(id);
    return parentId == null || !checked.has(parentId);
  });
}

/**
 * Whether two id lists hold the same ids in the same order.
 *
 * @param {ReadonlyArray<TreeSelectNodeId>} a
 * @param {ReadonlyArray<TreeSelectNodeId>} b
 * @returns {boolean}
 */
export function sameIds(a, b) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Ids in `next` missing from `prev`, and ids in `prev` missing from `next`.
 *
 * @param {ReadonlyArray<TreeSelectNodeId>} prev
 * @param {ReadonlyArray<TreeSelectNodeId>} next
 * @returns {{ added: Array<TreeSelectNodeId>, removed: Array<TreeSelectNodeId> }}
 */
export function diffIds(prev, next) {
  const prevSet = new Set(prev);
  const nextSet = new Set(next);
  return {
    added: next.filter((id) => !prevSet.has(id)),
    removed: prev.filter((id) => !nextSet.has(id)),
  };
}

/**
 * Ids that match no node while some lazy parent has not loaded its
 * children. Such an id may name a node that is not loaded yet, so the
 * component keeps it instead of dropping it. In a tree with no unloaded
 * parent, an unknown id is stale and none are returned.
 *
 * `cleared` names unloaded parents whose whole subtree the user
 * unchecked. They hold no saved checks, so they do not count.
 *
 * @param {ReadonlyArray<TreeSelectNodeId>} ids
 * @param {{ byId: ReadonlyMap<TreeSelectNodeId, TreeSelectBaseNode> }} index
 * @param {ReadonlySet<TreeSelectNodeId>} [cleared]
 * @returns {Array<TreeSelectNodeId>}
 */
export function unresolvedIds(ids, index, cleared) {
  const unknown = ids.filter((id) => !index.byId.has(id));
  if (unknown.length === 0) return unknown;
  for (const node of index.byId.values()) {
    if (!isUnloaded(node) || cleared?.has(node.id)) continue;
    return unknown;
  }
  return [];
}

/**
 * Whether a node is a lazy parent whose children have not loaded.
 *
 * @param {TreeSelectBaseNode} node
 * @returns {boolean}
 */
export function isUnloaded(node) {
  return node.hasChildren === true && !(node.nodes && node.nodes.length > 0);
}
