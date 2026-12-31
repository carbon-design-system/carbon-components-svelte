/**
 * With both sides beside each other, keep a selection to the side it starts
 * on: `data-side` on the code says which, for the styles. A selection that
 * starts elsewhere, such as "Select all", takes the lines as in one column.
 */
export function selectSide(node: HTMLElement): { destroy: () => void };
