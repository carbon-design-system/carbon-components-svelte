/** The words of a chart's summary. */
export type SummaryWords = {
  size: (
    series: number,
    points: number,
    from: string,
    to: string,
    locale?: string,
  ) => string;
  /** A chart with one value. */
  one: (value: string, at: string, locale?: string) => string;
  /** Every value is the same. */
  same: (value: string) => string;
  /** `part` is `NaN` from a start at or below zero, which has no percent. */
  change: (from: string, to: string, part: number, locale?: string) => string;
  /** `series` in a chart with several, whose x values are names. */
  highest: (value: string, at: string, series?: string) => string;
  lowest: (value: string, at: string, series?: string) => string;
  largest: (name: string, value: string) => string;
  rose: (name: string, part: number, locale?: string) => string;
  /** A series with an axis of its own. */
  alone: (name: string, from: string, to: string, locale?: string) => string;
  /** The size of a chart of points, such as a scatter plot. */
  points: (series: number, points: number, locale?: string) => string;
  /** The lowest and the highest value of an axis, in a chart of points. */
  range: (name: string, from: string, to: string) => string;
  limit: (name: string, from: string, to: string | undefined) => string;
};

/** `size` says everything, so a chart with one value has no words of its own. */
export type ReplacedWords = Omit<SummaryWords, "one">;

export const SUMMARY_WORDS: SummaryWords;

/** Words that say `sentences` after the size of the chart, and nothing else. */
export function replaceSummary(
  say: SummaryWords,
  sentences: ReadonlyArray<string | false>,
): ReplacedWords;

type DescribedGroup = {
  key: string | number;
  hidden?: boolean;
  /** Set on a prior period, which is no series of its own. */
  ghost?: string | number;
  axis?: "y" | "y2";
  xs: ArrayLike<number>;
  ys: ArrayLike<number>;
};

/** Describe a chart in two or three sentences. Empty without a value. */
export function describeChart(
  groups: ReadonlyArray<DescribedGroup>,
  options: {
    xLabel: (x: number) => string;
    yValue: (y: number) => string;
    /** Writes a value of the second axis. Defaults to `yValue`. */
    y2Value?: (y: number) => string;
    /** Whether the x values have an order, as time has and names have not. */
    ordered?: boolean;
    /** The shares at an x, which the chart shows instead of the values. */
    shareAt?: ((x: number) => Map<string | number, string>) | null;
    words?: Partial<SummaryWords>;
    locale?: string;
  },
): string;

/** How many points there are, and how far they reach along each axis. */
export function describePoints(
  groups: ReadonlyArray<DescribedGroup>,
  options: {
    xName: string;
    yName: string;
    xLabel: (x: number) => string;
    yValue: (y: number) => string;
    words?: Partial<SummaryWords>;
    locale?: string;
  },
): string;
