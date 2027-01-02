/** What a screen reader hears about a chart of parts of a whole. */
export type PartWords = {
  size: (count: number, total: string, locale?: string) => string;
  largest: (name: string, value: string) => string;
  /** Added to the part that is selected. */
  selected: string;
};

export const PART_WORDS: PartWords;

/** The same for a chart of the ways that people take. */
export const SEQUENCE_WORDS: PartWords;

/** What a screen reader hears about a chart whose parts stand in columns. */
export type ColumnWords = {
  size: (columns: number, series: number) => string;
  largest: (name: string, share: string) => string;
  /** Added to the part that is selected. */
  selected: string;
};

export const COLUMN_WORDS: ColumnWords;
