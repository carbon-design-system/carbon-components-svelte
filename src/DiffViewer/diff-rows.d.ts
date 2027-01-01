export interface DiffRow {
  /** Place in the whole diff, from 0. */
  index: number;
  change: "added" | "removed" | undefined;
  /** Line number before the change. */
  previousNumber: number | undefined;
  /** Line number after the change. */
  number: number | undefined;
  text: string;
  /** Columns before the first word. */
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
  /** Row of a change's grid. */
  place: number | undefined;
}

export interface DiffDetail {
  side: "old" | "new";
  number: number;
  id?: string | number;
}

export interface LineDetails<Item extends DiffDetail> {
  old: Item[];
  new: Item[];
}

export type DiffPart<Item extends DiffDetail> = { key: string } & (
  | { kind: "fold"; fold: DiffFold; isBelowDetails: boolean }
  | { kind: "code"; lines: DiffLine[] }
  | {
      kind: "details";
      side: "old" | "new";
      row: DiffRow;
      place: number | undefined;
      /** Whether it is the first in its row of the grid. */
      isFirst: boolean;
      items: { key: string | number; item: Item }[];
    }
);

export interface DiffGroup<Item extends DiffDetail> {
  /** The index of its first row, folded or not. */
  index: number;
  parts: DiffPart<Item>[];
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
  /** Whether it is in the indent. */
  indent: boolean;
  /** Whether it is in the start of the first word. */
  head: boolean;
}

/** Columns before the first word. */
export function indentOf(text: string): number;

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

/** The details of each line, by the index of its row. */
export function placeDetails<Item extends DiffDetail>(
  rows: DiffRow[],
  details: ReadonlyArray<Item>,
): Map<number, LineDetails<Item>>;

/**
 * Fold the lines that are further than `context` lines from a change. The
 * rows around a hidden line with details are added to `opened`.
 */
export function foldRows(
  rows: DiffRow[],
  context: number,
  opened: [from: number, to: number][],
  withDetails?: Iterable<number>,
): Array<DiffRow | DiffFold>;

/** Group the rows: each change, and each run of unchanged lines. */
export function groupRows<Item extends DiffDetail>(
  rows: Array<DiffRow | DiffFold>,
  split: boolean,
  placed: ReadonlyMap<number, LineDetails<Item>>,
): DiffGroup<Item>[];

/** The tokens of each line of `text`. */
export function tokenizeLines(
  text: string | undefined,
  tokenize:
    | ((code: string, language: string) => ReadonlyArray<DiffToken> | undefined)
    | undefined,
  language: string,
): DiffToken[][];

/**
 * Cut a line where its color changes, at the words that differ, and after its
 * indent and the start of its first word: a row that wraps would break
 * between the two, and leave its number alone.
 */
export function toSegments(
  row: Pick<DiffRow, "text" | "words">,
  tokens: DiffToken[] | undefined,
): DiffSegment[];
