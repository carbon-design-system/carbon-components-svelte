/** Keeps the extent of a mark on its axis. `set(null)` lets go of it. */
export function holdExtent(include: (value: number) => () => void): {
  set(next: ReadonlyArray<number> | null): void;
};

/** The lowest and the highest finite value, or `null` without one. */
export function extentOf(
  values: Iterable<number | null | undefined>,
): [number, number] | null;

/** The extent, with the lowest value above zero too, where a log axis starts. */
export function reachOf(
  values: ReadonlyArray<number | null | undefined>,
): number[] | null;
