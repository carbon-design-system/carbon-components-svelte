export type TextRun = {
  /** Where the characters stand in the text. */
  start: number;
  node: Text;
  /** Where they stand in the node. */
  offset: number;
  length: number;
};

export type TextIndex = {
  /**
   * What is read: white space is one space, and a new line stands between
   * blocks, so that neither markup nor indentation changes an offset.
   */
  text: string;
  runs: TextRun[];
};

export function createTextIndex(root: Node): TextIndex;

/**
 * `null` when no word stands between the offsets. White space at an end is part
 * of the range.
 */
export function toDomRange(
  index: TextIndex,
  start: number,
  end: number,
): Range | null;

/** What a range covers, without white space at its ends. */
export function toTextRange(
  index: TextIndex,
  range: Range,
): { start: number; end: number };
