// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** Dragging and the menu, for a table that is `reorderable`. */
export const lazyDataTableReorder = lazyComponent(
  () => import("./DataTableReorder.svelte"),
);

/** The dialog that asks for a position, with the Modal it brings. */
export const lazyDataTableReorderDialog = lazyComponent(
  () => import("./DataTableReorderDialog.svelte"),
);
