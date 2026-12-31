/**
 * The items of each column, in order. An item in no column of the board is
 * left out.
 */
export function groupByColumn<Item extends { column: unknown }>(
  items: ReadonlyArray<Item>,
  columns: ReadonlyArray<{ id: Item["column"] }>,
): Map<Item["column"], Item[]>;

/**
 * The items after one has moved, or `null` when nothing would change. Items
 * of other columns keep their places.
 * @param index The place in the column, without the item itself
 */
export function moveItem<Item extends { id: unknown; column: unknown }>(
  items: ReadonlyArray<Item>,
  id: Item["id"],
  column: Item["column"],
  index: number,
): { items: Item[]; index: number } | null;
