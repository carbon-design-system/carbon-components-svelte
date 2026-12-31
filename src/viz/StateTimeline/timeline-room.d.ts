export const ROW_GAP: number;
export const AXIS: number;
/** After the time, in pixels. */
export const END: number;

export type TimelineRoom = {
  /** For the names of the rows, in pixels. */
  side: number;
  plotWidth: number;
};

/**
 * How a timeline shares its width between the names and the time axis. `reach`
 * is what a mark takes of the room for the names.
 */
export function timelineRoom(
  names: ReadonlyArray<string>,
  width: number,
  labelWidth: number | undefined,
  reach?: number,
): TimelineRoom;
