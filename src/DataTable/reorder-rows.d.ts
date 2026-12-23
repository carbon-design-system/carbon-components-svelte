export type RowMove<Row extends { id: any }> = {
  rows: Row[];
  ids: Array<Row["id"]>;
  /** The place of the first moved row in `rows`. */
  index: number;
  /** Its place among the peers. */
  position: number;
};

/**
 * Moves rows together, in the order they have, among their `peers`: all rows,
 * or the ones of a group. Returns `null` when nothing would change.
 */
export function reorderRows<Row extends { id: any }>(
  rows: ReadonlyArray<Row>,
  peers: ReadonlyArray<Row>,
  ids: ReadonlyArray<Row["id"]>,
  to: { position: number } | { id: Row["id"]; after: boolean },
): RowMove<Row> | null;
