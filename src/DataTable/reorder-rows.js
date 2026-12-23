// @ts-check

/**
 * Moves rows together, in the order they have, among their `peers`: all rows,
 * or the ones of a group. The other rows keep their places in `rows`, so a
 * move in one group can't change the order of the groups.
 * @template {{ id: any }} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {ReadonlyArray<Row>} peers - In the order they have in `rows`
 * @param {ReadonlyArray<Row["id"]>} ids
 * @param {{ position: number } | { id: Row["id"]; after: boolean }} to - The place of the first one among the peers, or a peer to go next to
 * @returns {{ rows: Row[]; ids: Array<Row["id"]>; index: number; position: number } | null} `null` when nothing would change
 */
export function reorderRows(rows, peers, ids, to) {
  const moving = new Set(ids);
  const moved = peers.filter((row) => moving.has(row.id));
  const rest = peers.filter((row) => !moving.has(row.id));
  if (moved.length === 0) return null;

  let position = 0;
  if ("position" in to) {
    position = Math.min(Math.max(to.position, 0), rest.length);
  } else {
    const at = rest.findIndex((row) => row.id === to.id);
    if (at === -1) return null;
    position = to.after ? at + 1 : at;
  }

  const order = [...rest.slice(0, position), ...moved, ...rest.slice(position)];
  if (order.every((row, index) => row === peers[index])) return null;

  const places = new Set(peers);
  let next = 0;
  const result = rows.map((row) => (places.has(row) ? order[next++] : row));
  return {
    rows: result,
    ids: moved.map((row) => row.id),
    index: result.indexOf(moved[0]),
    position,
  };
}
