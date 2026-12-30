/** Keeps the extent of a mark on its axis. `set(null)` lets go of it. */
export function holdExtent(include: (value: number) => () => void): {
  set(next: [number, number] | null): void;
};

/** The lowest and the highest finite value, or `null` without one. */
export function extentOf(
  values: Iterable<number | null | undefined>,
): [number, number] | null;
