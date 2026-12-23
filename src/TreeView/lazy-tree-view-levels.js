// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** One level at a time, with the Button, list and menu it brings. */
export const lazyTreeViewLevels = lazyComponent(
  () => import("./TreeViewLevels.svelte"),
);
