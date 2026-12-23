// @ts-check

const ASCII = /^[\0-\x7f]*$/;

/** @param {string} text */
function plain(text) {
  const lower = text.toLowerCase();
  return ASCII.test(lower)
    ? lower
    : text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * @param {string} text
 * @param {string} query
 * @returns {[start: number, end: number] | null}
 */
export function findText(text, query) {
  const plainQuery = plain(query);
  if (plainQuery === "") return null;
  const at = plain(text).indexOf(plainQuery);
  if (at === -1) return null;
  if (ASCII.test(text)) return [at, at + plainQuery.length];

  // A letter can have another length without its accent.
  let start = 0;
  let end = 0;
  let seen = 0;
  for (const char of text) {
    const { length } = plain(char);
    if (seen + length <= at) start += char.length;
    // An accent of its own belongs to the letter before it.
    else if (seen >= at + plainQuery.length && length > 0) break;
    end += char.length;
    seen += length;
  }
  return [start, end];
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
