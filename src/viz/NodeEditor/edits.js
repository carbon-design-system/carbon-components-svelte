// @ts-check
// Edits as what changes, and not as copies of the rows. An app can change its
// rows between two edits, and undo leaves that alone.

/**
 * Make an edit, or take it back.
 *
 * @template N
 * @template L
 * @param {import("./edits.d.ts").Rows<N, L>} rows
 * @param {import("./edits.d.ts").Edit<N, L>} edit
 * @param {import("./edits.d.ts").ReadRows<N, L>} read
 * @param {boolean} [isBack]
 * @returns {import("./edits.d.ts").Rows<N, L>}
 */
export function applyEdit(rows, edit, read, isBack = false) {
  const { places, added, removed } = edit;
  const [come, go] = isBack ? [removed, added] : [added, removed];
  const at = new Map(
    places.map(({ id, from, to }) => [id, isBack ? from : to]),
  );
  const moved =
    at.size === 0
      ? rows.nodes
      : rows.nodes.map((row, i) => {
          const place = at.get(read.node(row, i));
          return place ? { ...row, [read.x]: place.x, [read.y]: place.y } : row;
        });
  return {
    nodes: exchange(moved, come?.nodes ?? [], go?.nodes ?? [], read.node),
    links: exchange(rows.links, come?.links ?? [], go?.links ?? [], read.link),
  };
}

/**
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {ReadonlyArray<{ row: T; at: number }>} come
 * @param {ReadonlyArray<{ row: T; at: number }>} go
 * @param {(row: T, index: number) => string} idOf
 * @returns {ReadonlyArray<T>}
 */
function exchange(rows, come, go, idOf) {
  if (come.length === 0 && go.length === 0) return rows;
  const gone = new Set(go.map(({ row, at }) => idOf(row, at)));
  const left = rows.filter((row, i) => !gone.has(idOf(row, i)));
  const there = new Set(left.map(idOf));
  for (const { row, at } of come)
    if (!there.has(idOf(row, at))) left.splice(at, 0, row);
  return left;
}

/**
 * Two moves of the same nodes, one after the other, are one.
 *
 * @template N
 * @template L
 * @param {import("./edits.d.ts").Edit<N, L> | undefined} last
 * @param {import("./edits.d.ts").Edit<N, L>} next
 * @returns {import("./edits.d.ts").Edit<N, L> | null}
 */
export function joinMoves(last, next) {
  if (!last?.isNudge || !next.isNudge) return null;
  if (last.places.length !== next.places.length) return null;
  const to = new Map(next.places.map((place) => [place.id, place.to]));
  const places = last.places.flatMap(({ id, from }) => {
    const end = to.get(id);
    return end ? [{ id, from, to: end }] : [];
  });
  return places.length === next.places.length ? { ...next, places } : null;
}
