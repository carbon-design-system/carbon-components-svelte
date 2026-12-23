/**
 * The rows people selected in a table whose rows come from a server one
 * page at a time. Holds no functions, so it can be sent as JSON.
 * - `"some"`: the rows with these `ids`.
 * - `"all"`: every row that `filters` match, except those in `except`.
 *   `total` is the number of matches when the selection was made.
 */
export type RowSelection<Id = string, Filters = unknown> =
  | { mode: "some"; ids: Id[] }
  | { mode: "all"; filters: Filters; except: Id[]; total: number };

/** Select every row the filters match, without their ids. */
export function selectAllRows<Filters>(
  filters: Filters,
  total: number,
): { mode: "all"; filters: Filters; except: []; total: number };

/** Count the selected rows, on every page. */
export function countSelectedRows<Id, Filters>(
  selection: RowSelection<Id, Filters>,
): number;

/** The selected ids among `rows`, for `selectedRowIds`. */
export function getSelectedRowIds<Id, Filters>(
  selection: RowSelection<Id, Filters>,
  rows: ReadonlyArray<{ id: Id }>,
): Id[];

/**
 * The next selection after `selectedRowIds` changed for `rows`. Rows that
 * aren't in `rows` keep their state.
 */
export function updateSelectedRows<Id, Filters>(
  selection: RowSelection<Id, Filters>,
  rows: ReadonlyArray<{ id: Id }>,
  selectedRowIds: ReadonlyArray<Id>,
): RowSelection<Id, Filters>;
