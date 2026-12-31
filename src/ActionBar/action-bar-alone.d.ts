import type { Readable } from "svelte/store";

/**
 * Let the parts of an `ActionBar` stand by themselves, in the size of the
 * store: nothing collapses, and each button is a tab stop.
 */
export declare function provideNoActionBar(
  size: Readable<"xs" | "sm" | "md" | "lg">,
): void;
