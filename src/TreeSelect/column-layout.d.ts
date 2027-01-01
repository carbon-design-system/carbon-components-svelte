export interface ColumnLayout {
  columnWidth: number;
  /** The height of the menu */
  height: number;
  /** Whether the window has room for two columns */
  fits: boolean;
  fieldWidth: number;
  /** From the start of the field to the far edge of the window */
  ahead: number;
  /** 0 without a layout */
  windowWidth: number;
}

/** Measure the room for columns below or above a field. */
export function columnLayout(options: {
  field: { left: number; right: number; top: number; bottom: number };
  viewport: { width: number; height: number };
  rtl: boolean;
  rowHeight: number;
  /** `false` for a field as wide as its text, which the columns don't go by. */
  fitsField?: boolean;
}): ColumnLayout;

/**
 * The width of a menu with `count` columns, and how far it moves toward the
 * start of the line to stay in the window.
 */
export function menuBox(
  layout: ColumnLayout,
  count: number,
): { width: number; shift: number };
