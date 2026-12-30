/** The width of a name in two lines, broken where they are as even as can be. */
export function widthInTwo(
  name: string,
  widthOf: (text: string) => number,
): number;

/**
 * A name in one line or, where that is too long, in two. The last one is cut
 * when it doesn't fit either.
 */
export function breakName(
  name: string,
  room: number,
  widthOf: (text: string) => number,
): string[];
