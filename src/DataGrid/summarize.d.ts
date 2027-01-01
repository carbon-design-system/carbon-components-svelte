import type { DataGridColumn, DataGridRange } from "./DataGrid.svelte.js";
import type { UnsavedChanges } from "./data-grid-utils.js";

export type DataGridSummaryResult = {
  /** The number of selected rows. */
  rows: number;
  /** The number of selected columns. */
  columns: number;
  /** The number of cells that hold a number. */
  count: number;
  /** The number of selected rows that aren't in `rows`. */
  missing: number;
  /** `undefined` when the numbers can't be added up: their columns have different `format`s or leave it out of `summary`, or rows are missing. */
  sum: number | undefined;
  /** `undefined` in the same cases as `sum`. */
  average: number | undefined;
  /** The `format` the numbers share. */
  format: DataGridColumn["format"];
};

/** Add up the numbers in a grid's selection. `null` when nothing is selected. */
export function summarizeDataGrid(
  rows: ReadonlyArray<Record<string, any> | undefined>,
  columns: ReadonlyArray<DataGridColumn>,
  selection: DataGridRange | null | undefined,
  /** The grid's `changes`, to add up the values that aren't saved. */
  changes?: UnsavedChanges,
): DataGridSummaryResult | null;
