export type EventMark<T> = {
  /** The middle of the mark, in pixels. */
  x: number;
  /** What it stands for, by time. */
  items: T[];
};

/** Marks that would touch are one mark, in the middle of what it stands for. */
export function mergeEvents<T>(
  events: ReadonlyArray<{ x: number; item: T }>,
  /** How wide a mark for that many events is, in pixels. */
  widthOf: (count: number) => number,
): EventMark<T>[];
