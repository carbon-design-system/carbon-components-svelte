/** A day without a time is its midnight. */
export type RunStripTime = Date | number | string;

export type RunStripRun = {
  start: RunStripTime;
  /** Without it, the run goes on until now. */
  end?: RunStripTime | null;
  /** Dark by default. `"neutral"` is gray, such as for a pause. */
  color?: import("./tokens.js").VizColor;
};

export type RunStripWait = {
  start: RunStripTime;
  /** Without it, the wait goes on until now. */
  end?: RunStripTime | null;
  /** `"info"`, the default, waits for something. `"error"` is stuck. */
  kind?: "info" | "error";
};

export type RunStripInput = {
  domain: readonly [RunStripTime, RunStripTime];
  runs?: ReadonlyArray<RunStripRun>;
  waits?: ReadonlyArray<RunStripWait>;
  now?: RunStripTime;
  utc?: boolean;
};

/** A part of the strip. `pct` and `size` are in percent of the domain. */
export type RunStripPart<Item> = {
  id: number;
  item: Item;
  /** In epoch milliseconds. `null` while it goes on. */
  start: number;
  end: number | null;
  pct: number;
  size: number;
};

export type RunStripLayout = {
  /** By start, without those outside the domain. */
  runs: RunStripPart<RunStripRun>[];
  waits: RunStripPart<RunStripWait>[];
  /** `null` without a `now` in the domain. */
  nowPct: number | null;
};

export function layoutRunStrip(input: RunStripInput): RunStripLayout;
