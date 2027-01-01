// @ts-check

/** About the width of a column, in pixels. */
const COLUMN = 240;

/** The tree takes over where the window has no room for two of these. */
const MIN_COLUMN = 208;

/** How far the menu stays from the edges of the window. */
const MARGIN = 16;

/** Half a row shows that there is more. */
const VISIBLE_ROWS = 8.5;

/**
 * @typedef {Object} ColumnLayout
 * @property {number} columnWidth
 * @property {number} height - The height of the menu
 * @property {boolean} fits - Whether the window has room for two columns
 * @property {number} fieldWidth
 * @property {number} ahead - From the start of the field to the far edge of the window
 * @property {number} windowWidth - 0 without a layout
 */

/**
 * Measure the room for columns below or above a field. A few of them share
 * its width.
 * @param {Object} options
 * @param {{ left: number, right: number, top: number, bottom: number }} options.field
 * @param {{ width: number, height: number }} options.viewport
 * @param {boolean} options.rtl
 * @param {number} options.rowHeight
 * @param {boolean} [options.fitsField] - `false` for a field as wide as its
 *   text, which the columns don't go by.
 * @returns {ColumnLayout}
 */
export function columnLayout({
  field,
  viewport,
  rtl,
  rowHeight,
  fitsField = true,
}) {
  const fieldWidth = field.right - field.left;
  const count = Math.max(1, Math.round(fieldWidth / COLUMN));
  const ownWidth = fieldWidth > 0 ? fieldWidth / count : MIN_COLUMN;
  const columnWidth = fitsField ? ownWidth : COLUMN;
  const ideal = VISIBLE_ROWS * rowHeight;
  const room = Math.max(viewport.height - field.bottom, field.top) - MARGIN;
  return {
    columnWidth,
    height:
      viewport.height > 0
        ? Math.min(ideal, Math.max(room, 2.5 * rowHeight))
        : ideal,
    fits:
      viewport.width === 0 ||
      viewport.width - 2 * MARGIN >= 2 * Math.max(columnWidth, MIN_COLUMN),
    fieldWidth,
    ahead: rtl ? field.right : viewport.width - field.left,
    windowWidth: viewport.width,
  };
}

/**
 * The width of a menu with `count` columns, and how far it moves toward the
 * start of the line to stay in the window. Past that, it scrolls sideways.
 * @param {ColumnLayout} layout
 * @param {number} count
 * @returns {{ width: number, shift: number }}
 */
export function menuBox(layout, count) {
  const { columnWidth, fieldWidth, ahead, windowWidth } = layout;
  const wanted = Math.max(fieldWidth, count * columnWidth);
  if (windowWidth === 0 || wanted <= fieldWidth + 0.5) {
    return { width: wanted, shift: 0 };
  }
  const width = Math.min(
    wanted,
    Math.max(fieldWidth, windowWidth - 2 * MARGIN),
  );
  return { width, shift: Math.min(0, ahead - MARGIN - width) };
}
