// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** Dragging, keys and the menu, for tabs that are `reorderable`. */
export const lazyTabsReorder = lazyComponent(
  () => import("./TabsReorder.svelte"),
);
