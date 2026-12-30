import type { ChartGroup, ChartScales, ChartSeriesKey } from "./model.js";

export type DumbbellOptions = {
  /** The series the bar starts at. Defaults to the first. */
  from?: ChartSeriesKey;
  /** The series the bar ends at. Defaults to the second. */
  to?: ChartSeriesKey;
};

export type Dumbbell = {
  /** Index of the x slot. */
  slot: number;
  /** What identifies each datum, as in `ChartContext.selectedKeys`. */
  fromKey: string;
  toKey: string;
  /** Position along the x scale. */
  along: number;
  /** Positions along the y scale. */
  start: number;
  end: number;
  from: number;
  to: number;
  fromColor: string;
  toColor: string;
};

/** The two series a dumbbell joins: those named, or else the first two. */
export function pairOf<Group extends { key: ChartSeriesKey }>(
  groups: ReadonlyArray<Group>,
  options?: DumbbellOptions,
): [Group, Group] | null;

/**
 * One dumbbell per slot: a dot at the `from` series' value, a dot at the
 * `to` series' value, and a bar between them. A slot missing either value
 * draws nothing.
 */
export function buildDumbbells(
  groups: ReadonlyArray<ChartGroup<unknown>>,
  scales: ChartScales,
  options?: DumbbellOptions,
): Dumbbell[];
