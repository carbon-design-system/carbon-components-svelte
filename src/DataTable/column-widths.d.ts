/** How narrow and how wide a column can be made, in pixels. */
export function columnBounds(
  header: {
    minWidth?: string | number | null;
    maxWidth?: string | number | null;
  },
  rem?: number,
): { min: number; max: number };

/** The width that fits a column to its content, in pixels. */
export function fittedWidth(
  header: {
    minWidth?: string | number | null;
    maxWidth?: string | number | null;
  },
  content: number,
  rem?: number,
): number;

/** A column's width once any column has one in pixels. */
export function columnWidth(
  header: { key: string; width?: string | null; minWidth?: string | null },
  widths: Readonly<Record<string, number>>,
): string;

/**
 * Share the room that the columns leave between them, in whole pixels. A
 * column takes no more than its limit.
 */
export function shareRoom(
  columns: ReadonlyArray<{ width: number; max: number }>,
  room: number,
): number[];
