export type Tile = {
  /** What a row is matched against, and what the tile shows. */
  id: string;
  label: string;
  /** From the top, starting at 0. */
  row: number;
  /** From the left, starting at 0. */
  column: number;
};

export type TileLayout = "us-states" | "europe";

/** The layouts that come with the library. */
export const TILE_LAYOUTS: Record<TileLayout, ReadonlyArray<Tile>>;

/** The tiles in reading order, with the size of their grid. */
export function resolveTiles(layout: TileLayout | ReadonlyArray<Tile>): {
  tiles: Tile[];
  rows: number;
  columns: number;
};

/**
 * The index of the tile above or below another in its column, or its own at
 * the end of the column.
 */
export function stepInColumn(
  tiles: ReadonlyArray<Tile>,
  index: number,
  by: 1 | -1,
): number;
