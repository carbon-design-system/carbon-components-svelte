// @ts-check
import { setContext } from "svelte";
import { readable } from "svelte/store";
import { noop } from "../utils/noop.js";
import { provideTooltipGroup } from "../utils/tooltip-group.js";

/**
 * Let the parts of an `ActionBar` stand by themselves, in the size of the
 * store: nothing collapses, and each button is a tab stop.
 *
 * @param {import("svelte/store").Readable<"xs" | "sm" | "md" | "lg">} size
 */
export function provideNoActionBar(size) {
  provideTooltipGroup();
  setContext("carbon:ActionBar", {
    size,
    orientation: readable("horizontal"),
    edgeToEdge: readable(false),
    hidden: readable(new Set()),
    hiddenGroups: readable(new Set()),
    tabStopId: readable(null),
    register: () => noop,
    update: noop,
  });
}
