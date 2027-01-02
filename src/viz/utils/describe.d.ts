/** The words of a chart's summary. */
export type SummaryWords = {
  size: (
    series: number,
    points: number,
    from: string,
    to: string,
    locale?: string,
  ) => string;
  /** `part` is `NaN` from a start at or below zero, which has no percent. */
  change: (from: string, to: string, part: number, locale?: string) => string;
  highest: (value: string, at: string) => string;
  lowest: (value: string, at: string) => string;
  largest: (name: string, value: string) => string;
  rose: (name: string, part: number, locale?: string) => string;
  limit: (name: string, from: string, to: string | undefined) => string;
};

export const SUMMARY_WORDS: SummaryWords;

/** Words that say `sentences` after the size of the chart, and nothing else. */
export function replaceSummary(
  say: SummaryWords,
  sentences: ReadonlyArray<string | false>,
): SummaryWords;

/** Describe a chart in two or three sentences. Empty without a value. */
export function describeChart(
  groups: ReadonlyArray<{
    key: string | number;
    hidden?: boolean;
    /** Set on a prior period, which is no series of its own. */
    ghost?: string | number;
    axis?: "y" | "y2";
    xs: ArrayLike<number>;
    ys: ArrayLike<number>;
  }>,
  options: {
    xLabel: (x: number) => string;
    yValue: (y: number) => string;
    ordered?: boolean;
    /** The shares at an x, which the chart shows instead of the values. */
    shareAt?: ((x: number) => Map<string | number, string>) | null;
    words?: Partial<SummaryWords>;
    locale?: string;
  },
): string;
