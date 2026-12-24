// @ts-check

/** @type {number[]} */
const NONE = [];

/**
 * The recent items in the order of `recentIds`, or `null` without any: Svelte
 * takes a new empty set for a change, and would render the options again.
 * @template {{ id: unknown }} Item
 * @param {ReadonlyArray<Item>} items
 * @param {ReadonlyArray<unknown> | undefined} recentIds
 * @returns {Set<Item> | null}
 */
export function pickRecent(items, recentIds) {
  if (!recentIds?.length) return null;
  const byId = new Map(items.map((item) => [item.id, item]));
  /** @type {Set<Item>} */
  const recent = new Set();
  for (const id of recentIds) {
    const item = byId.get(id);
    if (item) recent.add(item);
  }
  return recent.size > 0 ? recent : null;
}

/**
 * The characters of an item's name that the search found.
 * @template Item
 * @param {import("../utils/match-words.js").ItemSearchResult<Item> | null} found
 * @param {Item} item
 * @returns {number[]}
 */
export function foundIndices(found, item) {
  return found?.indices?.(item) ?? NONE;
}

/**
 * Whether a menu header names the items' own `group`, and not a section the
 * menu made, such as the recent items.
 * @param {{ group: string, items: ReadonlyArray<{ group?: string }> }} header
 * @returns {boolean}
 */
export function isItemGroup(header) {
  return header.items[0]?.group === header.group;
}
