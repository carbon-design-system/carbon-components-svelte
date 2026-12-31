export interface CodeToken {
  type: string | null;
  text: string;
}

export type Highlight = (
  code: string,
  language: string,
) => ReadonlyArray<CodeToken> | undefined;

export interface CodeSegment {
  start: number;
  text: string;
  type: string | null;
  marked: boolean;
  /** The whole match that it is a part of. */
  match: CodePart | undefined;
}

/** From 0, without its end. */
export type CodePart = readonly [start: number, end: number];

/** The lines to draw, from 0. */
export function linesInView(
  count: number,
  top: number,
  height: number,
  lineHeight: number,
): [from: number, to: number];

/** Colors the lines in view. A key press colors its block again, not the file. */
export function createColors(): (
  lines: ReadonlyArray<string>,
  highlight: Highlight | undefined,
  language: string,
  from: number,
  to: number,
) => Array<CodeToken[] | undefined>;

/**
 * Cuts a line where its color changes, and around the marked parts and the
 * matches of a search.
 */
export function toSegments(
  text: string,
  tokens: ReadonlyArray<CodeToken> | undefined,
  marks: ReadonlyArray<CodePart>,
  matches?: ReadonlyArray<CodePart>,
): CodeSegment[];
