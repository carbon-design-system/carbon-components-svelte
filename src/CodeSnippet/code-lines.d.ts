export type LineKind = "highlighted" | "added" | "removed";

export interface CodeSegment {
  /** Offset in the line. */
  start: number;
  text: string;
  /** Whether the text differs from the line it replaces, or that replaces it. */
  changed: boolean;
  /** Whether it is in the indent of a row. */
  indent?: boolean;
  /** Whether it is in the start of the first word, or in the indent of code that isn't drawn as rows. */
  head?: boolean;
}

export interface CodeRow {
  /** Place in the snippet, from 0. */
  position: number;
  /** The line's code, without its line break. */
  text: string;
  /** The text in pieces, when a diff line's words differ from its pair's, or the lines wrap. */
  segments: CodeSegment[] | undefined;
  /** Whether a line break ends the line. */
  eol: boolean;
  /** Columns before the first word. */
  indent: number;
  /** The line number and diff marker, drawn by CSS. */
  gutter: string;
  highlighted: boolean;
  change: "added" | "removed" | undefined;
}

export interface BuildRowsOptions {
  /** Read the first column as a diff marker. */
  diff: boolean;
  /** Number the lines. */
  numbers: boolean;
  /** The first line's number. */
  start: number;
  /**
   * The first line's number before a diff's change.
   * @default start
   */
  previousStart?: number;
  /** Numbers of the lines to highlight. */
  highlight: string | undefined;
  /** Whether long lines wrap. */
  wrap?: boolean;
  /**
   * Columns from one tab stop to the next.
   * @default 8
   */
  tabSize?: number;
}

/**
 * Parse a line list such as `"2,4-6"` into line numbers. Anything that is
 * not a number or a range is skipped, and a line outside `min` to `max` is
 * dropped, so a stale list never throws.
 */
export function parseLineRanges(
  spec: string | undefined,
  min: number,
  max: number,
): Set<number>;

/** Collapse sorted line numbers into runs. */
export function toRuns(lines: Iterable<number>): Array<[number, number]>;

/**
 * The default spoken description of a kind of line: "Lines 2, 4 to 6
 * highlighted."
 */
export function defaultLinesDescription(
  kind: LineKind,
  runs: Array<[number, number]>,
): string;

/**
 * Split `code` into lines, each keeping its line break so the rows' text
 * joins back to `code`. A trailing line break ends the last line instead of
 * starting an empty one, as in the unsplit snippet.
 */
export function splitLines(code: string): string[];

/**
 * Cut each line after its indent and the start of its first word. A row that
 * wraps would break between the two.
 */
export function cutHeads(code: string): CodeSegment[];

/**
 * Build the rows of a line-structured snippet. A diff's removed lines take
 * their numbers from the file before the change, the rest from the file
 * after it.
 */
export function buildRows(
  code: string,
  options: BuildRowsOptions,
): {
  rows: CodeRow[];
  /** The widest number's length. */
  digits: number;
  runs: Record<LineKind, Array<[number, number]>>;
};

/**
 * The text a diff snippet copies. `"diff"` is `code` as written, markers
 * included. `"result"` is the text after the change: removed lines dropped,
 * and the marker column taken off the rest.
 */
export function copyDiffText(code: string, mode: "diff" | "result"): string;
