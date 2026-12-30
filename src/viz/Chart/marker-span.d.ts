import type { ChartScales } from "./model.js";

export type MarkerSpan = {
  /** The ends as the x scale takes them: epoch ms, numbers or slot indexes. */
  from: number;
  to: number;
  /** The ends in pixels, inside the plot. */
  start: number;
  end: number;
  /** Whether the span goes on past that end of the plot. */
  startsBefore: boolean;
  endsAfter: boolean;
};

export function spanOf(
  scales: ChartScales,
  a: number,
  b: number,
): MarkerSpan | null;

/** The marks of a chart with one of them as it is now, or without it. */
export function withMark<Mark extends { key: object }>(
  list: ReadonlyArray<Mark>,
  key: object,
  mine: Mark | undefined,
): ReadonlyArray<Mark>;

/** A span with its ends in pixels. Without a text, it only takes its place. */
export type SpanLabel = {
  key: object;
  start: number;
  end: number;
  text: string;
};

export type PlacedSpanLabel = {
  x: number;
  y: number;
  anchor: "start" | "end";
  /** Cut where there is no room for all of it. */
  text: string;
};

export function placeSpanLabels(
  scales: ChartScales,
  spans: ReadonlyArray<SpanLabel>,
): Map<object, PlacedSpanLabel>;
