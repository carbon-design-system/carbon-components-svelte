export type SchedulePiece = {
  from: number;
  to: number;
  closed: boolean;
  /** The open time before it. */
  open: number;
  /** The closed spans before it. */
  strips: number;
};

export type SchedulePieces = {
  pieces: SchedulePiece[];
  /** All of the open time. */
  open: number;
  /** The number of closed spans. */
  strips: number;
};

export type ScheduleBlock = {
  from: number;
  to: number;
  /** `true` for a block that can make room. */
  movable?: boolean;
};

export type SchedulePlace = {
  plan: SchedulePieces;
  /** The other blocks of the row. */
  others: ReadonlyArray<ScheduleBlock>;
  /** The start to try. */
  from: number;
  /** The open time that the block takes. */
  length: number;
  direction?: -1 | 0 | 1;
  /** What stays free between two blocks. */
  gap?: number;
  /** A start is a multiple of it, unless it's beside a block. */
  grid?: number;
  /** Where the block can start, from the time to try. */
  snap?: (time: number) => number;
  /** Where the block was taken, which may stick out of the plan. */
  home?: number;
};

/** The width of a closed span, in pixels. */
export const STRIP_WIDTH: number;

/** Puts the spans next to each other. What is between two has no width. */
export function toPieces(
  spans: ReadonlyArray<{ from: number; to: number; closed?: boolean }>,
): SchedulePieces;

/** The open time from the start of the plan to `time`. */
export function openAt(plan: SchedulePieces, time: number): number;

/** The time after so much open time. */
export function timeAt(
  plan: SchedulePieces,
  at: number,
  edge?: "start" | "end",
): number;

/** The end of a block that takes `length` of open time. */
export function endAfter(
  plan: SchedulePieces,
  from: number,
  length: number,
): number;

/** The CSS length from the start of the axis to `time`. */
export function lengthTo(plan: SchedulePieces, time: number): string;

/** The CSS length between two times. */
export function lengthBetween(
  plan: SchedulePieces,
  from: number,
  to: number,
): string;

/** The pixels from the start of the axis to `time`. */
export function pixelsTo(
  plan: SchedulePieces,
  time: number,
  width: number,
): number;

/** The pixels of a block that lie before the start of the axis. */
export function pixelsBefore(
  plan: SchedulePieces,
  from: number,
  width: number,
): number;

/** The time at a point of the axis, or before it. */
export function timeAtPixel(
  plan: SchedulePieces,
  x: number,
  width: number,
): number;

/** The starts of the open spans, or with one span its hours. */
export function planTicks(plan: SchedulePieces): number[];

/** Where a held block lands, or `null` when there is no such place. */
export function findPlace(move: SchedulePlace): number | null;

/** Where one press of an arrow key puts a held block. */
export function stepPlace(
  move: SchedulePlace & { step: number },
): number | null;

/** The index of the block an arrow key goes to. */
export function nextBlock(
  blocks: ReadonlyArray<ScheduleBlock & { row: number }>,
  index: number,
  key: string,
): number;
