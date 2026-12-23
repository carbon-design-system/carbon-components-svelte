export type RemovedRow<Row> = {
  row: Row;
  index: number;
  /** The row before it, or `undefined` for the first one. */
  after: Row | undefined;
};

/** Take rows out, and remember the place of each one for `putRowsBack`. */
export function takeRows<Row extends { id: unknown }>(
  rows: ReadonlyArray<Row>,
  ids: ReadonlyArray<Row["id"]>,
): { left: Row[]; removed: RemovedRow<Row>[] };

/**
 * Put rows from `takeRows` back: each after the row it came after, or at its
 * old index when that row is gone. Rows that arrived since stay.
 */
export function putRowsBack<Row extends { id: unknown }>(
  rows: ReadonlyArray<Row>,
  removed: ReadonlyArray<RemovedRow<Row>>,
): Row[];
