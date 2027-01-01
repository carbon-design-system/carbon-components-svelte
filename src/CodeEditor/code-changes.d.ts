export interface CodeChange {
  kind: "added" | "changed" | "removed";
  line: number;
  endLine: number;
}

/** Nothing without saved lines. */
export function findChanges(
  saved: ReadonlyArray<string> | undefined,
  lines: ReadonlyArray<string>,
): CodeChange[];

/** The line that a step goes to. Nothing is above line 1. */
export function lineOfChange(change: CodeChange): number;

/** The index of the change after or before a line, around at the ends. */
export function changeFrom(
  changes: ReadonlyArray<CodeChange>,
  line: number,
  by: 1 | -1,
): number;

/** What to draw at the lines from `from` to `to`, both from 0. */
export function changeMarks(
  changes: ReadonlyArray<CodeChange>,
  from: number,
  to: number,
): { edges: Map<number, CodeChange["kind"]>; gaps: Set<number> };
