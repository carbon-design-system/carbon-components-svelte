/** What a screen reader hears about a chart of parallel axes. */
export type ParallelWords = {
  size: (rows: number, measures: number) => string;
  measure: (name: string, low: string, high: string) => string;
  /** How many rows are in every range. */
  inside: (count: number, total: number) => string;
  /** The names of the two ends of a range. */
  lowest: (name: string) => string;
  highest: (name: string) => string;
  selected: string;
};

export const PARALLEL_WORDS: ParallelWords;
