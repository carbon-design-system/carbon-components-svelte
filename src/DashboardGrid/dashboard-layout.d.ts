export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Drop {
  /** The place in the order, without the tile itself */
  index: number;
  /** The line that shows the place, in the coordinates of the boxes */
  line: { left: number; top: number; width: number; height: number };
}

/** The row of each tile, as the grid places them: a row's rest stays empty. */
export function findRows(
  tiles: ReadonlyArray<{ width: number }>,
  columns: number,
): number[];

/** The tiles after one has moved, or `null` when nothing would change. */
export function moveTile<Tile extends { id: unknown }>(
  tiles: ReadonlyArray<Tile>,
  id: Tile["id"],
  index: number,
): Tile[] | null;

/**
 * Where a tile dropped at `point` goes, or `null` when it stays. At the end
 * of a row, the line is in the row where the tile will stand.
 */
export function findDrop(options: {
  tiles: ReadonlyArray<{ id: unknown; width: number }>;
  /** The box of each tile, in the order of `tiles` */
  boxes: ReadonlyArray<Box>;
  id: unknown;
  point: { x: number; y: number };
  columns: number;
  rtl: boolean;
}): Drop | null;
