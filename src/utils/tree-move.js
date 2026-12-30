// @ts-check
/**
 * @typedef {string | number} Id
 * @typedef {{ id: Id; text?: any; editText?: string; hasChildren?: boolean; nodes?: ReadonlyArray<any> }} TreeNode
 */

/**
 * @template {TreeNode} T
 * @param {ReadonlyArray<T>} nodes
 * @param {Id} id
 * @returns {T | undefined}
 */
function findNode(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = node.nodes && findNode(node.nodes, id);
    if (found) return found;
  }
  return undefined;
}

/**
 * @template {ReadonlyArray<TreeNode>} Nodes
 * @param {Nodes} nodes
 * @param {{ id: Id; parentId: Id | null; index?: number }} move
 * @returns {Nodes}
 */
export function applyTreeMove(nodes, { id, parentId, index }) {
  const moved = findNode(nodes, id);
  if (!moved || findNode([moved], /** @type {Id} */ (parentId))) return nodes;
  if (parentId !== null && !findNode(nodes, parentId)) return nodes;

  /**
   * @param {ReadonlyArray<TreeNode>} list
   * @param {Id | null} listId
   * @returns {ReadonlyArray<TreeNode>}
   */
  function apply(list, listId) {
    let changed = false;
    /** @type {TreeNode[]} */
    const next = [];
    for (const node of list) {
      if (node.id === id) {
        changed = true;
        continue;
      }
      const children =
        node.nodes || node.id === parentId
          ? apply(node.nodes ?? [], node.id)
          : undefined;
      if (children === node.nodes) {
        next.push(node);
      } else {
        next.push({ ...node, nodes: children });
        changed = true;
      }
    }
    if (listId === parentId) {
      next.splice(index ?? next.length, 0, /** @type {TreeNode} */ (moved));
      changed = true;
    }
    return changed ? next : list;
  }
  return /** @type {Nodes} */ (apply(nodes, null));
}

/** @param {TreeNode} node */
export function isBranch(node) {
  return Array.isArray(node.nodes) || node.hasChildren === true;
}

export const byName = new Intl.Collator(undefined, { numeric: true });

/**
 * Where a node goes among nodes that are sorted by name.
 * @param {ReadonlyArray<TreeNode>} siblings Without the node itself
 * @param {TreeNode} node
 * @returns {number}
 */
export function indexByName(siblings, node) {
  // Branches can be sorted on their own, above the rest.
  const firstLeaf = siblings.findIndex((item) => !isBranch(item));
  const branchesFirst =
    firstLeaf > 0 && !siblings.slice(firstLeaf).some(isBranch);
  const start = branchesFirst && !isBranch(node) ? firstLeaf : 0;
  const end = branchesFirst && isBranch(node) ? firstLeaf : siblings.length;
  const name = String(node.editText ?? node.text);
  for (let i = start; i < end; i++) {
    if (byName.compare(String(siblings[i].text), name) > 0) {
      return i;
    }
  }
  return end;
}

/**
 * @param {import("./tree-move.js").TreeRow} row
 * @param {import("./tree-move.js").TreePlaces} tree
 * @param {{ at: number; depth: number }} pointer
 * @param {boolean} ordered
 * @returns {import("./tree-move.js").TreeDrop}
 */
export function dropOnRow(row, tree, pointer, ordered) {
  const { id, branch, open, depth } = row;
  const parentId = tree.parentIdOf(id);
  if (!ordered) {
    return { parentId: branch ? id : parentId, index: null, line: null };
  }
  const index = tree.childIdsOf(parentId).indexOf(id);
  if (pointer.at < (branch ? 0.25 : 0.5)) {
    return { parentId, index, line: { after: false, depth } };
  }
  const count = tree.childIdsOf(id).length;
  if (branch && pointer.at < 0.75) {
    return { parentId: id, index: count, line: null };
  }
  if (open && count > 0) {
    return { parentId: id, index: 0, line: { after: true, depth: depth + 1 } };
  }
  // At the end of a branch, the pointer's depth picks which one to leave.
  let place = { parentId, index, depth };
  while (
    place.depth > Math.max(pointer.depth, 0) &&
    place.parentId !== null &&
    place.index === tree.childIdsOf(place.parentId).length - 1
  ) {
    const outerId = tree.parentIdOf(place.parentId);
    place = {
      parentId: outerId,
      index: tree.childIdsOf(outerId).indexOf(place.parentId),
      depth: place.depth - 1,
    };
  }
  return {
    parentId: place.parentId,
    index: place.index + 1,
    line: { after: true, depth: place.depth },
  };
}
