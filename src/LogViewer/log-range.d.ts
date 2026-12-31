export type LogSelection = { from: string | number; to: string | number };

export type LogRange = {
  /**
   * The places in `items` of the first and the last marked one. An end that
   * isn't there marks nothing, and the other end marks its own item. A range
   * that was there loses its oldest items with the log.
   */
  find(
    items: ReadonlyArray<{ id?: string | number }>,
    selection: LogSelection | null,
  ): [start: number, end: number] | null;
  /** Another log came, in which nothing was there before. */
  reset(): void;
};

export function createLogRange(): LogRange;

export function sameSelection(
  a: LogSelection | null,
  b: LogSelection | null,
): boolean;
