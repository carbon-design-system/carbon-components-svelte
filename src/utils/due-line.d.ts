import type { Readable } from "svelte/store";

export const minuteClock: Readable<number>;

export function timeShare(time: number, from: number, to: number): number;

/** Times in epoch milliseconds, `NaN` when unset. */
export interface DueTimes {
  from: number;
  to: number;
  now: number;
  since: number;
  due: number;
  settledAt: number;
  /** Minutes before `due`. */
  soon: number;
  urgent: boolean;
}

/** A stretch of the line, in shares from 0 to 1. */
export interface DueStretch {
  start: number;
  end: number;
}

export interface DueLineParts {
  waited?: DueStretch;
  left?: DueStretch & {
    kind: "ahead" | "later" | "soon" | "overdue" | "urgent";
  };
  settled?: number;
}

export function getDueLine(times: DueTimes): DueLineParts;

export function getFullHours(
  from: number,
  to: number,
  timeZone?: string,
): number[];

export function fitHours(labels: {
  width: number;
  hourWidth: number;
  nowWidth: number;
  hours: ReadonlyArray<number>;
  now: number;
}): { now: number; shown: Set<number> };
