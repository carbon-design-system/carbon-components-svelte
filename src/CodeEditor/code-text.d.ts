/** Text in `[from, to)` to replace with `insert`, and the selection after. */
export interface CodeEdit {
  from: number;
  to: number;
  insert: string;
  start: number;
  end: number;
}

export interface IndentOptions {
  indent: "spaces" | "tabs";
  tabSize: number;
}

/** A place in the code, from line 1 and column 1. */
export interface CodePosition {
  line: number;
  column: number;
}

export function toLines(text: string): string[];

export function columnsOf(text: string, tabSize: number): number;

export function positionAt(text: string, offset: number): CodePosition;

export function offsetAt(
  lines: ReadonlyArray<string>,
  line: number,
  column: number,
): number;

export function indentEdit(
  text: string,
  start: number,
  end: number,
  options: IndentOptions,
  outdent?: boolean,
): CodeEdit | null;

export function newLineEdit(
  text: string,
  start: number,
  end: number,
  options: IndentOptions,
): CodeEdit;
