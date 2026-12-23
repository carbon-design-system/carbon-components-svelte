// @ts-check

/** @typedef {import("./row-selection.js").RowSelection<any, any>} Selection */

/**
 * Select every row the filters match, without their ids.
 * @template Filters
 * @param {Filters} filters
 * @param {number} total
 * @returns {{ mode: "all"; filters: Filters; except: []; total: number }}
 */
export function selectAllRows(filters, total) {
  return { mode: "all", filters, except: [], total };
}

/**
 * Count the selected rows, on every page.
 * @param {Selection} selection
 */
export function countSelectedRows(selection) {
  return selection.mode === "all"
    ? Math.max(0, selection.total - selection.except.length)
    : selection.ids.length;
}

/**
 * The selected ids among `rows`, for `selectedRowIds`.
 * @template {{ id: any }} Row
 * @param {Selection} selection
 * @param {ReadonlyArray<Row>} rows
 * @returns {Array<Row["id"]>}
 */
export function getSelectedRowIds(selection, rows) {
  const all = selection.mode === "all";
  const listed = new Set(all ? selection.except : selection.ids);
  return rows.map((row) => row.id).filter((id) => listed.has(id) !== all);
}

/**
 * The next selection after `selectedRowIds` changed for `rows`. Rows that
 * aren't in `rows` keep their state.
 * @template {Selection} S
 * @param {S} selection
 * @param {ReadonlyArray<{ id: any }>} rows
 * @param {ReadonlyArray<any>} selectedRowIds
 * @returns {S}
 */
export function updateSelectedRows(selection, rows, selectedRowIds) {
  const shown = new Set(rows.map((row) => row.id));
  const checked = new Set(selectedRowIds);
  if (selection.mode === "all") {
    return {
      ...selection,
      except: [
        ...selection.except.filter((id) => !shown.has(id)),
        ...[...shown].filter((id) => !checked.has(id)),
      ],
    };
  }
  return {
    ...selection,
    ids: [
      ...selection.ids.filter((id) => !shown.has(id)),
      ...[...shown].filter((id) => checked.has(id)),
    ],
  };
}
