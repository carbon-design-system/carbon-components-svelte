import { withUnsavedValues } from "./data-grid-utils.js";

/** @typedef {import("./DataGrid.svelte").DataGridColumn} DataGridColumn */

/**
 * @param {ReadonlyArray<Record<string, any> | undefined>} rows
 * @param {ReadonlyArray<DataGridColumn>} columns
 * @param {import("./DataGrid.svelte").DataGridRange | null | undefined} selection
 * @param {import("./data-grid-utils.js").UnsavedChanges} [changes]
 */
export function summarizeDataGrid(rows, columns, selection, changes) {
  if (!selection) return null;
  const { startRow, endRow, startColumn, endColumn } = selection;
  const picked = columns.slice(startColumn, endColumn + 1);
  let count = 0;
  let missing = 0;
  let total = 0;
  /** @type {Set<DataGridColumn>} */
  const used = new Set();

  for (let index = startRow; index <= endRow; index++) {
    const row = withUnsavedValues(rows[index], changes);
    if (!row) {
      missing++;
      continue;
    }
    for (const column of picked) {
      const value = row[column.key];
      if (typeof value !== "number" || !Number.isFinite(value)) continue;
      count++;
      total += value;
      used.add(column);
    }
  }

  const numeric = [...used];
  const format = numeric[0]?.format;
  const adds =
    missing === 0 &&
    count > 0 &&
    numeric.every((column) => column.format === format) &&
    // A text that depends on the row, such as its currency, has no total.
    (format?.length ?? 0) < 2;
  /** @param {"sum" | "average"} figure */
  const allows = (figure) =>
    adds &&
    numeric.every(({ summary }) => !summary || summary.includes(figure));

  return {
    rows: endRow - startRow + 1,
    columns: picked.length,
    count,
    missing,
    sum: allows("sum") ? total : undefined,
    average: allows("average") ? total / count : undefined,
    format: adds ? format : undefined,
  };
}
