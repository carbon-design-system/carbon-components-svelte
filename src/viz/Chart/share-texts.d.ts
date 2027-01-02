import type { ChartGroup, ChartSeriesKey } from "./model.js";

/** The share of each visible series at an x, in percent that add up to 100. */
export function shareTexts(
  groups: ReadonlyArray<
    Pick<ChartGroup<any>, "key" | "xs" | "ys" | "hidden" | "ghost">
  >,
  x: number,
  locale?: string,
): Map<ChartSeriesKey, string>;

/** An amount with its share behind it: `1,428 (74%)`. */
export function withShare(value: string, share?: string): string;
