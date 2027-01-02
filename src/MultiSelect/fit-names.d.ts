/**
 * How many of the names fit on one line of `room` pixels, with a comma
 * between them and "+N" after them when some are left out.
 */
export function countFittingNames(
  names: ReadonlyArray<string>,
  room: number,
  measure: (text: string) => number,
  locale?: string,
): number;
