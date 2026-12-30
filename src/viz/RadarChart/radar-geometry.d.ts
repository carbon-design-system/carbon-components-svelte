type Read<T> = (row: T, index: number) => unknown;

/** What each series has on each axis, or `null`. */
export type RadarValues = {
  axes: string[];
  series: Array<{ key: string; values: Array<number | null> }>;
};

/**
 * One axis for each name, in the order of the rows. Rows of the same series
 * on the same axis are summed.
 */
export function readRadar<T>(
  rows: ReadonlyArray<T>,
  read: { axis: Read<T>; value: Read<T>; series: Read<T> },
): RadarValues;

export type RadarWeb = {
  width: number;
  height: number;
  cx: number;
  cy: number;
  radius: number;
  axes: Array<{
    /** The end of the axis. */
    x: number;
    y: number;
    labelX: number;
    labelY: number;
    anchor: "start" | "middle" | "end";
    /** The name, in one line or two. */
    lines: string[];
  }>;
};

/**
 * A web that leaves room for the names around it. A name beside it is broken
 * in two lines before the web gets smaller, and cut last.
 */
export function layoutWeb(
  names: ReadonlyArray<string>,
  options: {
    width: number;
    radius: number;
    widthOf: (text: string) => number;
  },
): RadarWeb;

export type RadarRing = {
  value: number;
  /** An SVG path. */
  d: string;
  /**
   * Between the last axis and the first. `null` where rings are too close, and
   * with fewer than three axes.
   */
  label: { x: number; y: number } | null;
};

/** Rings at round values, up to `max`. */
export function layoutRings(web: RadarWeb, max: number): RadarRing[];

export type RadarShape = {
  /** Its line, open where a value is missing. */
  line: string;
  /** Its area, or an empty string where a value is missing. */
  area: string;
  points: Array<{ x: number; y: number } | null>;
};

export function layoutShape(
  web: RadarWeb,
  values: ReadonlyArray<number | null>,
  max: number,
): RadarShape;

/** The end of a scale that all the values fit on. */
export function radarMax(
  series: ReadonlyArray<{ values: ReadonlyArray<number | null> }>,
): number;

/** The axis nearest to a point, by its angle, or -1 without one. */
export function nearestAxis(web: RadarWeb, x: number, y: number): number;
