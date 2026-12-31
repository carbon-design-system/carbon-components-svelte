import type { VizColor, VizPalette } from "../utils/tokens.js";

export type TimeLike = Date | number | string;

/** A stretch of a span, on the same time scale as the span's `start`. */
export type SpanPart = {
  start: TimeLike;
  /** Takes precedence over `duration`. */
  end?: TimeLike;
  /** Length in milliseconds. */
  duration?: number;
  /** What colors the stretch. The span's own group by default. */
  group?: string;
  failed?: boolean;
};

export type Span<T> = {
  /** As the data gave it. */
  id: string | number;
  parent: string | number | null;
  depth: number;
  label: string;
  group: string;
  /** Epoch milliseconds or offsets, as the data gave them, before clipping. */
  from: number;
  to: number;
  duration: number;
  /** Milliseconds after the start of the axis. */
  offset: number;
  failed: boolean;
  /** On the chain of spans that decided how long the whole took. */
  critical: boolean;
  datum: T;
  index: number;
};

export type SpanBar = {
  group: string;
  duration: number;
  failed: boolean;
  color: string | undefined;
  /** Percentages of the axis, after clipping. */
  startPct: number;
  widthPct: number;
};

export type SpanRow<T> = {
  key: string;
  span: Span<T>;
  /** Whether the span has children, shown or not. */
  branch: boolean;
  collapsed: boolean;
  /** The whole span, or `null` outside the axis. */
  extent: { startPct: number; widthPct: number } | null;
  /** Whether `bars` are its parts, and not the span itself. */
  parted: boolean;
  bars: SpanBar[];
};

export type SpanOptions<T> = {
  id: (row: T, index: number) => string | number;
  /** `null`, `undefined`, or `""` for a root span. */
  parent: (row: T, index: number) => string | number | null | undefined;
  start: (row: T, index: number) => TimeLike;
  /** Ignored when `end` is given. */
  duration?: (row: T, index: number) => number;
  end?: (row: T, index: number) => TimeLike;
  parts?: (row: T, index: number) => ReadonlyArray<SpanPart> | undefined;
  label?: (row: T, index: number) => string | number;
  group?: (row: T, index: number) => string | number | null | undefined;
  failed?: (row: T, index: number) => boolean | undefined;
  /** Ids whose descendants are left out. */
  collapsed?: ReadonlyArray<string | number>;
  /** The earliest start and the latest end by default. */
  domain?: readonly [TimeLike, TimeLike];
  /** Color per group. */
  groups?: Record<string, VizColor>;
  palette?: VizPalette;
  locale?: string;
  utc?: boolean;
  /** Label the axis with times of day and not with offsets. */
  absolute?: boolean;
};

export type SpanTree<T> = {
  domain: [number, number];
  groups: Array<{ key: string; color: string | undefined }>;
  ticks: Array<{ value: number; pct: number; label: string }>;
  /** Depth first, parents before their children, collapsed subtrees left out. */
  rows: SpanRow<T>[];
};

/** Milliseconds, or `NaN` without a usable time. */
export function toTime(value: TimeLike | undefined): number;

/**
 * Order spans as a tree and place each on a shared time scale. The critical
 * path runs from each root through whichever child ends last. A span without
 * a usable time is left out, and one that would make a cycle is a root.
 */
export function buildSpans<T>(
  rows: ReadonlyArray<T>,
  options: SpanOptions<T>,
): SpanTree<T>;
