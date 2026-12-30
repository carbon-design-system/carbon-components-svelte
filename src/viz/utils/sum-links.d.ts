type Read<T> = (row: T, index: number) => unknown;

export type ReadLinks<T> = {
  source: Read<T>;
  target: Read<T>;
  value: Read<T>;
};

export type SummedLink<T = unknown> = {
  source: string;
  target: string;
  value: number;
  rows: T[];
};

/**
 * Add up the rows of each pair, in the order first seen. A row without a
 * positive amount is no link.
 */
export function sumLinks<T>(
  rows: ReadonlyArray<T>,
  read: ReadLinks<T>,
): SummedLink<T>[];

/** The names at the ends of links, in the order first seen. */
export function linkNames(
  links: ReadonlyArray<{ source: string; target: string }>,
): string[];
