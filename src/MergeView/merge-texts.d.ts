export interface MergeConflict {
  /** The line of `result` that it starts at, from 1. */
  line: number;
  /** The lines both versions changed. `result` has these. */
  base: string[];
  current: string[];
  incoming: string[];
}

export interface MergedTexts {
  /** The merged text. A conflict has the lines of `base`, never markers. */
  result: string;
  /** Empty when nothing is left to decide. */
  conflicts: MergeConflict[];
}

/**
 * Merge two versions of a text, by line. A change that only one of them made
 * is in `result`, and so is one that both made.
 */
export function mergeTexts(
  base: string,
  current: string,
  incoming: string,
): MergedTexts;

export interface MergePart {
  /** Which version changed the lines. */
  kind: "same" | "current" | "incoming" | "both" | "conflict";
  base: string[];
  current: string[];
  incoming: string[];
  /** Places of the first line in each text, from 0. */
  baseStart: number;
  currentStart: number;
  incomingStart: number;
}

export interface Merge {
  parts: MergePart[];
  /** The line ending of each line of `current`. */
  endings: string[];
  /** The ending for other lines. */
  ending: string;
  /** Whether the last line has an ending. */
  endsWithBreak: boolean;
}

export function linesOf(text: string): string[];

export function isSameLines(
  a: ReadonlyArray<string>,
  b: ReadonlyArray<string>,
): boolean;

export function mergeLines(
  base: string,
  current: string,
  incoming: string,
): Merge;

export function mergedLines(part: MergePart): string[];

export function joinParts(
  merge: Merge,
  linesOf: (part: MergePart, index: number) => ReadonlyArray<string>,
): string;
