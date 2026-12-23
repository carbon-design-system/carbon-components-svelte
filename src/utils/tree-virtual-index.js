// @ts-check
/**
 * Virtualization helper for TreeView: a size-cache index that avoids
 * materializing a full visible row array.
 *
 * Complexity (after build):
 * - build: O(n) time and one size entry per node
 * - getRowAt: O(siblings along the path) — flat/wide lists are O(index),
 *   not O(depth)
 * - findIndexById: O(n) worst case — a linear document-order search with no
 *   reverse id→index map, so unlike getRowAt/collectRows it can't use
 *   sizeById to skip a subtree before finding the id inside it
 * - collectRows: one cursor walk — O(path-to-start + window), not
 *   O(width × window) from independent getRowAt calls
 */

import { isExpandableNode } from "./is-expandable-node.js";
import { ROOT_BRANCH } from "./tree-branches.js";

export { isExpandableNode };

/**
 * Build a size cache and row lookup for virtualized trees.
 * Allocates one number per node (visible subtree size), not a row object
 * per visible line — so expand-all on 100k+ nodes stays cheap.
 *
 * @template {{ id: string | number; nodes?: T[]; disabled?: boolean; hasChildren?: boolean }} T
 * @param {ReadonlyArray<T>} nodes
 * @param {Set<string | number>} expandedIdsSet
 * @param {ReadonlyMap<string | number | symbol, { rows: ReadonlyArray<any>; total: number }>} [branches] -
 *   Rows to add after a branch's children, and how many children it has in all.
 * @returns {{
 *   totalCount: number,
 *   getRowAt: (index: number) => { node: T; depth: number; parentId: string | number | null; posInSet: number; setSize: number; hasChildren: boolean } | null,
 *   collectRows: (startIndex: number, endIndex: number) => Array<{ node: T; depth: number; parentId: string | number | null; posInSet: number; setSize: number; hasChildren: boolean }>,
 *   findIndexById: (id: string | number) => number,
 *   getPathAt: (index: number) => Array<{ node: T; depth: number; parentId: string | number | null; posInSet: number; setSize: number; hasChildren: boolean }>,
 * }}
 */
export function createTreeVirtualIndex(nodes, expandedIdsSet, branches) {
  /** @type {Map<string | number, number>} */
  const sizeById = new Map();

  /** @type {Map<string | number | symbol, ReadonlyArray<T>>} */
  const listById = new Map();

  /**
   * `children` followed by the extra rows of the branch `id`.
   * @param {string | number | symbol} id
   * @param {ReadonlyArray<T>} children
   * @returns {ReadonlyArray<T>}
   */
  function listOf(id, children) {
    const rows = branches?.get(id)?.rows;
    if (!rows || rows.length === 0) return children;
    let list = listById.get(id);
    if (!list) {
      list = [...children, ...rows];
      listById.set(id, list);
    }
    return list;
  }

  /**
   * @param {T} node
   * @returns {ReadonlyArray<T> | null} The rows under an open node, if any.
   */
  function openList(node) {
    if (!expandedIdsSet.has(node.id)) return null;
    const list = listOf(node.id, node.nodes ?? []);
    return list.length > 0 ? list : null;
  }

  /**
   * @param {string | number | symbol} id
   * @param {ReadonlyArray<T>} list
   */
  function setSizeOf(id, list) {
    const branch = branches?.get(id);
    if (!branch) return list.length;
    return Math.max(branch.total, list.length - branch.rows.length);
  }

  const topList = listOf(ROOT_BRANCH, nodes);

  /**
   * Visible row count for `node` including itself.
   * @param {T} node
   * @returns {number}
   */
  function visibleSize(node) {
    const cached = sizeById.get(node.id);
    if (cached != null) return cached;

    let size = 1;
    for (const child of openList(node) ?? []) {
      size += visibleSize(child);
    }
    sizeById.set(node.id, size);
    return size;
  }

  let totalCount = 0;
  for (const node of topList) {
    totalCount += visibleSize(node);
  }

  /**
   * @param {ReadonlyArray<T>} list
   * @param {number} depth
   * @param {string | number | null} parentId
   * @param {number} targetIndex
   * @param {number} indexOffset
   * @param {Array<{ node: T; depth: number; parentId: string | number | null; posInSet: number; setSize: number; hasChildren: boolean }>} [path]
   * Filled with the parents of the row, from the top level down.
   * @returns {{ node: T; depth: number; parentId: string | number | null; posInSet: number; setSize: number; hasChildren: boolean } | null}
   */
  function rowAtInList(list, depth, parentId, targetIndex, indexOffset, path) {
    let offset = indexOffset;
    const setSize = setSizeOf(parentId ?? ROOT_BRANCH, list);
    for (let i = 0; i < list.length; i++) {
      const node = list[i];
      const size = sizeById.get(node.id) ?? 1;
      if (targetIndex < offset + size) {
        const row = {
          node,
          depth,
          parentId,
          posInSet: i + 1,
          setSize,
          hasChildren: isExpandableNode(node),
        };
        if (targetIndex === offset) return row;
        const children = openList(node);
        if (children) {
          path?.push(row);
          return rowAtInList(
            children,
            depth + 1,
            node.id,
            targetIndex,
            offset + 1,
            path,
          );
        }
        return null;
      }
      offset += size;
    }
    return null;
  }

  /**
   * @param {number} index
   */
  function getRowAt(index) {
    if (index < 0 || index >= totalCount) return null;
    return rowAtInList(topList, 0, null, index, 0);
  }

  /**
   * The parents of a row, from the top level down, then the row.
   * Empty for an index out of range.
   * @param {number} index
   */
  function getPathAt(index) {
    if (index < 0 || index >= totalCount) return [];
    /** @type {Array<{ node: T; depth: number; parentId: string | number | null; posInSet: number; setSize: number; hasChildren: boolean }>} */
    const path = [];
    const row = rowAtInList(topList, 0, null, index, 0, path);
    if (row) path.push(row);
    return path;
  }

  /**
   * Collect `[startIndex, endIndex)` in one cursor walk: skip whole
   * subtrees via `sizeById` until `start`, then emit until `end`.
   * @param {number} startIndex
   * @param {number} endIndex
   */
  function collectRows(startIndex, endIndex) {
    const start = Math.max(0, startIndex);
    const end = Math.min(totalCount, endIndex);
    /** @type {Array<{ node: T; depth: number; parentId: string | number | null; posInSet: number; setSize: number; hasChildren: boolean }>} */
    const rows = [];
    if (start >= end) return rows;

    /** @type {Array<{ list: ReadonlyArray<T>; depth: number; parentId: string | number | null; index: number; offset: number }>} */
    const stack = [
      { list: topList, depth: 0, parentId: null, index: 0, offset: 0 },
    ];

    while (stack.length > 0 && rows.length < end - start) {
      const frame = stack[stack.length - 1];
      if (frame.index >= frame.list.length) {
        stack.pop();
        continue;
      }

      const i = frame.index;
      const node = frame.list[i];
      const size = sizeById.get(node.id) ?? 1;
      const nodeStart = frame.offset;
      const nodeEnd = nodeStart + size;

      if (nodeEnd <= start) {
        // Entire subtree is before the window — skip it.
        frame.index++;
        frame.offset = nodeEnd;
        continue;
      }

      if (nodeStart >= end) break;

      if (nodeStart >= start && nodeStart < end) {
        rows.push({
          node,
          depth: frame.depth,
          parentId: frame.parentId,
          posInSet: i + 1,
          setSize: setSizeOf(frame.parentId ?? ROOT_BRANCH, frame.list),
          hasChildren: isExpandableNode(node),
        });
      }

      frame.index++;
      frame.offset = nodeEnd;

      // Descend when the window still needs rows inside this expanded subtree.
      const children =
        nodeStart + 1 < end && nodeEnd > start ? openList(node) : null;
      if (children) {
        stack.push({
          list: children,
          depth: frame.depth + 1,
          parentId: node.id,
          index: 0,
          offset: nodeStart + 1,
        });
      }
    }

    return rows;
  }

  /**
   * @param {string | number} id
   * @returns {number} visible index, or -1 if not currently visible
   */
  function findIndexById(id) {
    const needle = String(id);
    /**
     * @param {ReadonlyArray<T>} list
     * @param {number} indexOffset
     * @returns {number}
     */
    function findInList(list, indexOffset) {
      let offset = indexOffset;
      for (let i = 0; i < list.length; i++) {
        const node = list[i];
        if (String(node.id) === needle) return offset;
        const size = sizeById.get(node.id) ?? 1;
        const children = size > 1 ? openList(node) : null;
        if (children) {
          const found = findInList(children, offset + 1);
          if (found >= 0) return found;
        }
        offset += size;
      }
      return -1;
    }
    return findInList(topList, 0);
  }

  return { totalCount, getRowAt, getPathAt, collectRows, findIndexById };
}
