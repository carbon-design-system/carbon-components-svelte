import type { DiffLine } from "./diff-rows.js";

/**
 * Keep a selection of code to where it starts: `data-side` says, for the
 * styles, which side that is, or "both" in one column. Details are left out.
 * A selection that starts elsewhere, such as "Select all", takes the lines as
 * in one column.
 * @param allLines - The lines to copy from where some aren't in the DOM.
 */
export function selectSide(
  node: HTMLElement,
  allLines?: () => DiffLine[],
): {
  update: (allLines?: () => DiffLine[]) => void;
  destroy: () => void;
};
