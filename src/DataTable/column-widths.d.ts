/** How narrow and how wide a column can be made, in pixels. */
export function columnBounds(
  header: {
    minWidth?: string | number | null;
    maxWidth?: string | number | null;
  },
  rem?: number,
): { min: number; max: number };

/** A column's width once any column has one in pixels. */
export function columnWidth(
  header: { key: string; width?: string | null; minWidth?: string | null },
  widths: Readonly<Record<string, number>>,
): string;
