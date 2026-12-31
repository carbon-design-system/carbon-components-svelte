// @ts-check

/**
 * @template {{ column: any }} Item
 * @param {ReadonlyArray<Item>} items
 * @param {ReadonlyArray<{ id: any }>} columns
 * @returns {Map<any, Item[]>}
 */
export function groupByColumn(items, columns) {
  /** @type {Map<any, Item[]>} */
  const lists = new Map(columns.map(({ id }) => [id, []]));
  for (const item of items) lists.get(item.column)?.push(item);
  return lists;
}

/**
 * @template {{ id: any; column: any }} Item
 * @param {ReadonlyArray<Item>} items
 * @param {Item["id"]} id
 * @param {Item["column"]} column
 * @param {number} index
 * @returns {{ items: Item[]; index: number } | null}
 */
export function moveItem(items, id, column, index) {
  const item = items.find((other) => other.id === id);
  if (!item) return null;
  const rest = items.filter((other) => other !== item);
  const peers = rest.filter((other) => other.column === column);
  const place = Math.min(Math.max(index, 0), peers.length);
  if (item.column === column) {
    const before = items.filter((other) => other.column === column);
    if (before.indexOf(item) === place) return null;
  }
  const next = peers[place];
  const last = peers[peers.length - 1];
  let at = rest.length;
  if (next) at = rest.indexOf(next);
  else if (last) at = rest.indexOf(last) + 1;
  const moved = item.column === column ? item : { ...item, column };
  return {
    items: [...rest.slice(0, at), moved, ...rest.slice(at)],
    index: place,
  };
}
