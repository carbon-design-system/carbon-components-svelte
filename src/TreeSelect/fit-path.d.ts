/** Stands for the names that are left out. */
export const CUT: "…";

/** Between two names. */
export const SEPARATOR: " / ";

/**
 * The first name of a path to show in `room` pixels. Whole names go from the
 * start, since the last one says the most. It stays when it doesn't fit.
 */
export function firstFittingName(
  names: ReadonlyArray<string>,
  room: number,
  measure: (text: string) => number,
): number;
