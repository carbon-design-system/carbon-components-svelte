/**
 * Keep a selection of code to where it starts: `data-side` says, for the
 * styles, which side that is, or "both" in one column. Details are left out.
 * A selection that starts elsewhere, such as "Select all", takes the lines as
 * in one column.
 */
export function selectSide(node: HTMLElement): { destroy: () => void };
