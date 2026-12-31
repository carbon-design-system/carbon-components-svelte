// @ts-check

/**
 * @typedef {import("./dashboard-layout.js").Box} Box
 * @typedef {import("./dashboard-layout.js").Drop} Drop
 */

/** Half the gap between tiles, less half of the line in it, in px. */
const LINE_OFFSET = 7;
const LINE_SIZE = 2;
/** How far beside the grid, and above or below it, a drop still counts. */
const REACH_X = 32;
const REACH_Y = 64;

/**
 * @param {ReadonlyArray<{ width: number }>} tiles
 * @param {number} columns
 * @returns {number[]}
 */
export function findRows(tiles, columns) {
  let row = 0;
  let used = 0;
  return tiles.map(({ width }) => {
    const span = Math.min(width, columns);
    if (used + span > columns) {
      row += 1;
      used = 0;
    }
    used += span;
    return row;
  });
}

/**
 * @template {{ id: any }} Tile
 * @param {ReadonlyArray<Tile>} tiles
 * @param {Tile["id"]} id
 * @param {number} index
 * @returns {Tile[] | null}
 */
export function moveTile(tiles, id, index) {
  const from = tiles.findIndex((tile) => tile.id === id);
  const to = Math.min(Math.max(index, 0), tiles.length - 1);
  if (from === -1 || from === to) return null;
  const moved = tiles.filter((_, at) => at !== from);
  moved.splice(to, 0, tiles[from]);
  return moved;
}

/**
 * @param {Box} box
 * @param {number} x
 * @param {number} y
 */
function distance(box, x, y) {
  return Math.hypot(
    Math.max(box.left - x, 0, x - box.right),
    Math.max(box.top - y, 0, y - box.bottom),
  );
}

/**
 * @param {object} options
 * @param {ReadonlyArray<{ id: any; width: number }>} options.tiles
 * @param {ReadonlyArray<Box>} options.boxes
 * @param {any} options.id
 * @param {{ x: number; y: number }} options.point
 * @param {number} options.columns
 * @param {boolean} options.rtl
 * @returns {Drop | null}
 */
export function findDrop({ tiles, boxes, id, point: { x, y }, columns, rtl }) {
  const from = tiles.findIndex((tile) => tile.id === id);
  const own = boxes[from];
  if (!own || tiles.length < 2 || distance(own, x, y) === 0) return null;

  const left = Math.min(...boxes.map((box) => box.left));
  const right = Math.max(...boxes.map((box) => box.right));
  const top = Math.min(...boxes.map((box) => box.top));
  const bottom = Math.max(...boxes.map((box) => box.bottom));
  if (x < left - REACH_X || x > right + REACH_X) return null;
  if (y < top - REACH_Y || y > bottom + REACH_Y) return null;

  const now = findRows(tiles, columns);
  const peers = tiles
    .map((tile, at) => ({ tile, box: boxes[at], row: now[at] }))
    .filter((_, at) => at !== from);

  let nearest = 0;
  for (const [at, { box }] of peers.entries()) {
    if (distance(box, x, y) < distance(peers[nearest].box, x, y)) nearest = at;
  }
  const { tile, box } = peers[nearest];
  const behind =
    tile.width >= columns
      ? y > (box.top + box.bottom) / 2
      : x > (box.left + box.right) / 2 !== rtl;
  const index = nearest + (behind ? 1 : 0);
  const moved = moveTile(tiles, id, index);
  if (!moved) return null;

  const before = peers[index - 1];
  const next = peers[index];
  const then = findRows(moved, columns);
  /**
   * @param {Box} beside
   * @param {boolean} atEnd
   */
  const upright = (beside, atEnd) => ({
    left:
      atEnd === rtl
        ? beside.left - LINE_OFFSET - LINE_SIZE
        : beside.right + LINE_OFFSET,
    top: beside.top,
    width: LINE_SIZE,
    height: beside.bottom - beside.top,
  });

  if (columns > 1) {
    if (before && next && before.row === next.row) {
      return { index, line: upright(next.box, false) };
    }
    if (before && then[index] === then[index - 1]) {
      return { index, line: upright(before.box, true) };
    }
    if (next && then[index] === then[index + 1]) {
      return { index, line: upright(next.box, false) };
    }
  }
  return {
    index,
    line: {
      left,
      top: next
        ? next.box.top - LINE_OFFSET - LINE_SIZE
        : Math.max(...peers.map((peer) => peer.box.bottom)) + LINE_OFFSET,
      width: right - left,
      height: LINE_SIZE,
    },
  };
}
