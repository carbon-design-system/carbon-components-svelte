// @ts-check

const LENGTH = /^\s*(\d*\.?\d+)(px|rem)\s*$/;

/** The narrowest a column gets: its padding, and room for a short word. */
const MIN_WIDTH = 64;
/** Where a column without a `maxWidth` stops. */
const MAX_WIDTH = 1600;
/** Where a column without a `maxWidth` stops when it's fitted to its content. */
const MAX_FIT = 480;
/** A column that has no width next to ones that do, such as a new one. */
const DEFAULT_WIDTH = "10rem";

/**
 * A length in pixels, or `undefined` for one that depends on the layout.
 * @param {string | number | null | undefined} length
 * @param {number} rem
 */
function toPixels(length, rem) {
  if (typeof length === "number") return length;
  const [, value, unit] = LENGTH.exec(length ?? "") ?? [];
  if (value === undefined) return undefined;
  return Number.parseFloat(value) * (unit === "rem" ? rem : 1);
}

/**
 * How narrow and how wide a column can be made, in pixels.
 * @param {{ minWidth?: string | number | null; maxWidth?: string | number | null }} header
 * @param {number} [rem]
 */
export function columnBounds({ minWidth, maxWidth }, rem = 16) {
  const min = Math.max(toPixels(minWidth, rem) ?? 0, MIN_WIDTH);
  return { min, max: Math.max(toPixels(maxWidth, rem) ?? MAX_WIDTH, min) };
}

/**
 * The width that fits a column to its content, in pixels.
 * @param {{ minWidth?: string | number | null; maxWidth?: string | number | null }} header
 * @param {number} content
 * @param {number} [rem]
 */
export function fittedWidth(header, content, rem = 16) {
  const { min } = columnBounds(header, rem);
  const max = toPixels(header.maxWidth, rem) ?? MAX_FIT;
  return Math.max(Math.min(Math.ceil(content), max), min);
}

/**
 * A column's width once any column has one in pixels. A share of the table
 * means nothing then, as the table is as wide as its columns.
 * @param {{ key: string; width?: string | null; minWidth?: string | null }} header
 * @param {Readonly<Record<string, number>>} widths
 */
export function columnWidth({ key, width, minWidth }, widths) {
  if (widths[key] !== undefined) return `${widths[key]}px`;
  const declared = width ?? minWidth;
  return declared && !declared.includes("%") ? declared : DEFAULT_WIDTH;
}

/**
 * Share the room that the columns leave between them, in whole pixels. A
 * column takes no more than its limit.
 * @template {{ width: number; max: number }} Column
 * @param {ReadonlyArray<Column>} columns
 * @param {number} room - The width of all of them together
 * @returns {number[]}
 */
export function shareRoom(columns, room) {
  const widths = columns.map(({ width }) => width);
  let left = Math.floor(room - widths.reduce((sum, width) => sum + width, 0));
  let open = columns.map((_, i) => i).filter((i) => widths[i] < columns[i].max);
  while (left > 0 && open.length > 0) {
    const part = Math.max(Math.floor(left / open.length), 1);
    for (const i of open) {
      const more = Math.min(part, columns[i].max - widths[i], left);
      widths[i] += more;
      left -= more;
    }
    open = open.filter((i) => widths[i] < columns[i].max);
  }
  return widths;
}
