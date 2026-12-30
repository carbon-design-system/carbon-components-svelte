import type { TimeValue } from "../utils/time-value.js";

export type StateTimelineOptions<T> = {
  row: (row: T, index: number) => string | number;
  state: (row: T, index: number) => string | number;
  start: (row: T, index: number) => TimeValue;
  end: (row: T, index: number) => TimeValue;
  /** Defaults to the earliest start and the latest end. */
  domain?: readonly [TimeValue, TimeValue];
  /** The states that come first, in this order. */
  order?: ReadonlyArray<string>;
  utc?: boolean;
};

export type StateSpan<T> = {
  /** The row and the index in the data: `"Press 4/7"`. */
  id: string;
  row: string;
  state: string;
  /** Epoch milliseconds, also where the axis cuts the span. */
  from: number;
  to: number;
  duration: number;
  datum: T;
  index: number;
  /** From the start of the axis and wide, in percent of it. */
  start: number;
  width: number;
};

export type StateTimeline<T> = {
  domain: [number, number];
  states: string[];
  rows: { key: string; spans: StateSpan<T>[] }[];
  /** Whether any span starts or ends within a day. */
  timed: boolean;
};

/**
 * A row per name, in the order the names come up. A span that the axis cuts
 * is shorter, and one outside of it is left out.
 */
export function buildStateTimeline<T>(
  rows: ReadonlyArray<T>,
  options: StateTimelineOptions<T>,
): StateTimeline<T>;
