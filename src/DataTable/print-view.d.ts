/**
 * Split columns into parts that each fit `pageWidth`, in pixels. Every part
 * starts with the first column, and has one more even if it doesn't fit.
 * Returns the column indexes of each part.
 */
export function splitColumns(
  widths: ReadonlyArray<number>,
  pageWidth?: number,
): number[][];

export type PrintColumn = {
  label: string;
  /** Width on paper, in pixels. */
  width: number;
  /** Whether the text aligns to the end. */
  end: boolean;
  /** Whether the text is a number, at the right edge in both directions. */
  number: boolean;
};

/**
 * Build the table that prints in place of a `DataTable`. Plain DOM and not a
 * component: `beforeprint` runs inside `window.print()`, and Svelte 3 and 4
 * would only update after the page printed.
 */
export function createPrintView<Item>(options: {
  className: string;
  title: string;
  about: string;
  columns: ReadonlyArray<PrintColumn>;
  rows: ReadonlyArray<Item>;
  getText: (row: Item, columnIndex: number) => string;
  /** Whether the row is the heading of the rows after it. */
  isGroup: (row: Item) => boolean;
  /** The text of the total row for each column, or `null` for none. */
  totals: ReadonlyArray<string> | null;
  wide: "split" | "turn";
  partText: (part: number, total: number) => string;
}): HTMLDivElement;
