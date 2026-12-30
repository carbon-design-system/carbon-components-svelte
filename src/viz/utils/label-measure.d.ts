import type { ActionReturn } from "svelte/action";

/** How wide a text of the labels is, in pixels. */
export type LabelMeasure = (text: string) => number;

/**
 * Svelte action for an empty text in the style of the labels. It calls `set`
 * with a function that measures a label, and again when a font arrives.
 */
export function measureLabels(
  node: Element,
  set: (widthOf: LabelMeasure) => void,
): ActionReturn;
