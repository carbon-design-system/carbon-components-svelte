// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** Makes the handles of a table with columns that can be resized work. */
export const lazyDataTableResize = lazyComponent(
  () => import("./DataTableResize.svelte"),
);
