// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** What opens and closes a row, for a table with an `editable` column. */
export const lazyDataTableEdit = lazyComponent(
  () => import("./DataTableEdit.svelte"),
);

/** The fields, with the inputs they bring. */
export const lazyDataTableEditField = lazyComponent(
  () => import("./DataTableEditField.svelte"),
);
