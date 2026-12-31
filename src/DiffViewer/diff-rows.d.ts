export interface DiffRow {
  /** Place in the whole diff, from 0. */
  index: number;
  change: "added" | "removed" | undefined;
  /** Line number before the change. */
  previousNumber: number | undefined;
  /** Line number after the change. */
  number: number | undefined;
  text: string;
  /** Leading spaces. */
  indent: number;
  /** Offsets `[start, end, ...]` of the words that differ. */
  words: number[];
  /** Place in its change with both sides beside each other, from 1. */
  place: number;
}

export interface DiffFold {
  /** The index of its first row. */
  index: number;
  rows: DiffRow[];
  /** What the line after it belongs to, such as a class and a method. */
  scope: string;
}

export interface DiffLine {
  row: DiffRow;
  /** The old side of an unchanged line. */
  isTwin: boolean;
  key: string;
}

export interface DiffGroup {
  /** The index of its first row. */
  index: number;
  changed: boolean;
  lines: DiffLine[];
}

/** Firefox puts all rows of a grid after the 10,000th in one place. */
export const MAX_GRID_ROWS: number;

export type LineEnding = "LF" | "CRLF";

/** What two texts differ in besides their lines. */
export type DiffNote =
  | { kind: "binary" }
  | { kind: "lineEndings"; from: LineEnding; to: LineEnding }
  | { kind: "finalNewline"; added: boolean };

export interface DiffToken {
  type: string | null;
  text: string;
}

export interface DiffSegment {
  /** Offset in the line. */
  start: number;
  text: string;
  /** Syntax token type. */
  type: string | null;
  changed: boolean;
}

/** Compare two texts. A missing one is a file that is new or deleted. */
export function buildDiff(
  before: string | undefined,
  after: string | undefined,
): {
  rows: DiffRow[];
  added: number;
  removed: number;
  /** The most rows a change takes with both sides beside each other. */
  longest: number;
  /** The widest number's length. */
  digits: number;
  notes: DiffNote[];
};

/**
 * What a line belongs to: the lines above it that are indented less, such as
 * a class and a method, from the outside in.
 */
export function findScope(rows: DiffRow[], index: number): string;

/** Fold the lines that are further than `context` lines from a change. */
export function foldRows(
  rows: DiffRow[],
  context: number,
  opened: ReadonlySet<number>,
): Array<DiffRow | DiffFold>;

/**
 * Group the rows between two folds. With both sides beside each other, each
 * change and each run of unchanged lines is a group.
 */
export function groupRows(
  rows: Array<DiffRow | DiffFold>,
  split: boolean,
): Array<DiffFold | DiffGroup>;

/** The tokens of each line of `text`. */
export function tokenizeLines(
  text: string | undefined,
  tokenize:
    | ((code: string, language: string) => ReadonlyArray<DiffToken> | undefined)
    | undefined,
  language: string,
): DiffToken[][];

/** Cut a line where its color changes, and at the words that differ. */
export function toSegments(
  row: DiffRow,
  tokens: DiffToken[] | undefined,
): DiffSegment[];
