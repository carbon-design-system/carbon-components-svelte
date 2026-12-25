export type TextRun = {
  /** Offset of the run in its text. */
  start: number;
  text: string;
  /** Whether the other text doesn't have these words. */
  changed: boolean;
};

/**
 * Split two versions of a text into runs that are the same and runs that
 * changed, in whole words. Nothing is marked when the two have little in
 * common.
 */
export function compareTexts(
  before: string,
  after: string,
): { before: TextRun[]; after: TextRun[] };
