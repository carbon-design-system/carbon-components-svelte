/**
 * The name and the value that a block has room for, in pixels. A name is
 * whole or cut after three letters or more, a value is whole, and the value
 * goes first. What doesn't fit is empty.
 */
export function fitText(
  name: string,
  value: string,
  width: number,
  /** The value stands below the name. */
  stacked?: boolean,
  /** How wide a text is. Estimated without it. */
  widthOf?: (text: string) => number,
): { name: string; value: string };

/** Leaves out the names that are cut to the same letters. */
export function dropRepeats<T extends { name: string; value: string }>(
  texts: ReadonlyArray<T>,
  names: ReadonlyArray<string>,
): ReadonlyArray<T>;
