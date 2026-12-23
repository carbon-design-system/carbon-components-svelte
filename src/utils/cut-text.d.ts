/**
 * Finds what to hide in `text`, where dots take its place, so that the rest
 * `fits`. The start gives way before the part that `from` points at, or
 * before the file ending. Empty when all of it fits.
 */
export function cutText(
  text: string,
  fits: (pieces: string[]) => boolean,
  from?: string | number,
): Array<[start: number, end: number]>;
