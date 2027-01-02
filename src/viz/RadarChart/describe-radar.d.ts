import type { RadarValues } from "./radar-geometry.js";

/** What a screen reader hears about a radar chart. */
export type RadarWords = {
  size: (axes: number, series: number) => string;
  series: (
    series: string,
    highest: { axis: string; value: string },
    lowest: { axis: string; value: string },
  ) => string;
  /** Every value of the series is the same. */
  same: (series: string, value: string) => string;
  selected: string;
};

export const RADAR_WORDS: RadarWords;

/** How many axes and series there are, and that with the ends of each series. */
export function describeRadar(
  radar: RadarValues,
  write: (value: number | null) => string,
  words: RadarWords,
): { size: string; summary: string };
