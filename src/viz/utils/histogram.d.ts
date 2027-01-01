import type { Bin } from "./bin.js";

/** One value, or the ends of a range, with `null` for an open one. */
export type HistogramMarker =
  number | readonly [low: number | null, high: number | null] | null;

export type HistogramBar = {
  bin: Bin;
  /** Height relative to the fullest bin, 0 to 100. */
  pct: number;
  index: number;
  /** Whether this bin holds the marker, or overlaps a marked range. */
  marked: boolean;
};

export type HistogramGeometry = {
  bars: HistogramBar[];
  domain: [number, number];
  /**
   * Positions across the domain, 0 to 100: one for a value, and one for each
   * end of a range that isn't open.
   */
  markers: number[];
};

/**
 * The ends of a marked range, low to high, with `null` for an open one, or
 * `null` for a marker that is one value or nothing.
 */
export function markedRange(
  marker: HistogramMarker | undefined,
): [low: number | null, high: number | null] | null;

/**
 * Bar heights for a list of bins, as percentages of the fullest bin, with the
 * position of an optional marker across the binned domain. The bin that holds
 * the marker is flagged. A marker outside the domain is clamped to the nearer
 * end and flags that end bin. A range flags the bins it overlaps.
 */
export function getHistogramGeometry(
  bins: ReadonlyArray<Bin>,
  marker?: HistogramMarker,
): HistogramGeometry;
