// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** Dragging, cut and paste, and undo, for a tree that is `movable`. */
export const lazyTreeViewMove = lazyComponent(
  () => import("./TreeViewMove.svelte"),
);
