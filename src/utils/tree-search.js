// @ts-check

import { findAllText } from "./find-text.js";

/**
 * @param {string} text
 * @param {string} query
 * @returns {[start: number, end: number] | null}
 */
export function findText(text, query) {
  return findAllText(text, query, 1)[0] ?? null;
}

/**
 * @param {ReadonlyArray<{ id: string | number; text?: unknown; nodes?: ReadonlyArray<any> }>} nodes
 * @param {string} query
 * @param {string | number} [startId]
 * @returns {import("./tree-search.js").TreeSearch}
 */
export function searchTree(nodes, query, startId) {
  /** @type {import("./tree-search.js").TreeSearch} */
  const result = {
    ids: [],
    ranges: new Map(),
    inside: new Map(),
    firstId: null,
  };
  let started = false;

  /** @param {typeof nodes} list */
  function visit(list) {
    for (const node of list) {
      if (node.id === startId) started = true;
      const range = findText(String(node.text ?? ""), query);
      if (range) {
        result.ids.push(node.id);
        result.ranges.set(node.id, range);
        if (started) result.firstId ??= node.id;
      }
      if (!node.nodes) continue;
      const before = result.ids.length;
      visit(node.nodes);
      const inside = result.ids.length - before;
      if (inside > 0) result.inside.set(node.id, inside);
    }
  }
  visit(nodes);
  result.firstId ??= result.ids[0] ?? null;
  return result;
}
