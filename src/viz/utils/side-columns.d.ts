/** A column of values beside the time of a chart. */
export type SideColumn = {
  /** The field of the data to read. */
  key: string;
  header: string;
  align?: "start" | "end";
  format?: import("./format-compact.js").NumberFormat;
  /** Between the name and the time, or after the time, which is the default. */
  place?: "start" | "end";
};

/** The text of a cell. Only numbers have a format. */
export function writeCell(
  column: SideColumn,
  value: unknown,
  locale?: string,
): string;

export function readCell(column: SideColumn, fields: unknown): any;

export type GuessOptions = {
  columns: ReadonlyArray<SideColumn>;
  /** What the cells read. */
  rows: ReadonlyArray<unknown>;
  /** For the names, in pixels. */
  side: number;
  width: number;
  /** After the time, in pixels. */
  end: number;
  locale?: string;
};

/**
 * Where the time starts and how wide it is, from the text of the cells: a
 * guess until the table is drawn, as a cell can have more than text.
 */
export function guessTime(options: GuessOptions): {
  start: number;
  size: number;
};

/**
 * Follow where a cell of a table starts, and how wide it and its row are. The
 * cells around it decide.
 */
export function measureCell(
  node: HTMLElement,
  onMeasure: (place: { start: number; size: number; row: number }) => void,
): { destroy(): void };
