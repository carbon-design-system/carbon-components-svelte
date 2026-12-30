export type TaskState = "done" | "running" | "planned" | "late";

/** How to read a row, resolved from the props of `GanttChart`. */
export type ReadTask<T> = {
  id?: (row: T, index: number) => string | number;
  label?: (row: T, index: number) => string | number;
  group?: (row: T, index: number) => string | number;
  start: (row: T, index: number) => Date | number | string | null | undefined;
  end: (row: T, index: number) => Date | number | string | null | undefined;
  progress?: (row: T, index: number) => number | null | undefined;
  dependsOn?: (
    row: T,
    index: number,
  ) => string | number | ReadonlyArray<string | number> | null | undefined;
};

export type Task<T> = {
  id: string;
  label: string;
  group: string;
  /** Without, the times are `NaN`. */
  hasDates: boolean;
  /** Epoch milliseconds. A day without a time lasts until it is over. */
  from: number;
  to: number;
  /** The end as it was given, to write it. */
  last: number;
  /** Where the bar ends: at `today` for a late task. */
  until: number;
  /** Whether it is one moment or one day. */
  isPoint: boolean;
  duration: number;
  /** From 0 to 1, or `null` without the prop. */
  progress: number | null;
  state: TaskState;
  /** Since the day it should have ended on. */
  daysLate: number;
  /** The ids of the tasks it waits for, of those that are in the plan. */
  waitsFor: string[];
  /** Those of them that aren't over when it starts. */
  tooSoon: string[];
  datum: T;
  index: number;
};

export type Plan<T> = {
  /** In the order they first appear. */
  groups: Array<{ key: string; tasks: Task<T>[] }>;
  /** In the order they are drawn. */
  tasks: Task<T>[];
  domain: [from: number, to: number];
};

export function readPlan<T>(
  rows: ReadonlyArray<T>,
  read: ReadTask<T>,
  options?: {
    today?: number;
    domain?: readonly [Date | number | string, Date | number | string];
    utc?: boolean;
  },
): Plan<T>;

export type PlacedTask<T> = Task<T> & {
  /** The top of the row, in pixels. */
  y: number;
  /** Shares of the time that is shown, in percent. */
  left: number;
  right: number;
  /** The end of the stripes of a late task. */
  over: number;
  /** Whether it has no dates, or is before or after what is shown. */
  isOut: boolean;
};

export type PlanLink = {
  id: string;
  from: string;
  to: string;
  /** The task starts before what it waits for is over. */
  isEarly: boolean;
  line: string;
  head: string;
};

export type PlanSizes = {
  /** The width of the time axis, in pixels. */
  width: number;
  rowHeight: number;
  groupHeight: number;
  /** From the top of a row to its bar. */
  barTop: number;
};

export function placePlan<T>(
  plan: Plan<T>,
  sizes: PlanSizes,
): {
  tasks: PlacedTask<T>[];
  links: PlanLink[];
  height: number;
};

/**
 * Lines of time with their names to the right of them, as many as fit. Weeks
 * start on a Monday, as in `TimelineAxis`.
 */
export function planTicks(
  domain: readonly [number, number],
  width: number,
  options?: { locale?: string; utc?: boolean },
): Array<{ value: number; at: number; label: string }>;
