export type PlacedMark = {
  /** Whether the label stands before its line. */
  before: boolean;
  /** The row of the label, 0 beside the ticks. */
  row: number;
  /** The ends of the label with its line, in pixels of the axis. */
  from: number;
  to: number;
};

/**
 * A label stands after its line, or before it where the axis ends or the next
 * line is too close. Without room on either side it goes down a row.
 */
export function placeMarks<M extends { x: number; width: number }>(
  marks: ReadonlyArray<M>,
  axis: number,
  /** How far a label may pass the end of the axis. @default 60 */
  pastEnd?: number,
): Array<M & PlacedMark>;

/** Whether a mark covers the label of a tick. */
export function isCovered(
  tick: { from: number; to: number },
  marks: ReadonlyArray<{ x: number } & PlacedMark>,
): boolean;
