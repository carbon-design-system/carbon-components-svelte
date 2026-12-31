// @ts-check
// Where the labels of the marks go on the axis below the rows.

/** Between a line and its label. */
const GAP = 6;
/** Between two labels, and between a label and a tick. */
const APART = 4;
/** How far a label may pass the end of the axis, into the room for durations. */
const PAST_END = 60;

/** @typedef {import("./mark-layout.d.ts").PlacedMark} PlacedMark */

/**
 * A label stands after its line, or before it where the axis ends or the next
 * line is too close. Without room on either side it goes down a row. The last
 * mark is placed first, so a line that goes down never crosses a label.
 *
 * @template {{ x: number; width: number }} M
 * @param {ReadonlyArray<M>} marks In the order of the axis.
 * @param {number} axis Its width.
 * @returns {Array<M & PlacedMark>}
 */
export function placeMarks(marks, axis) {
  /** @type {Array<M & PlacedMark>} */
  const placed = [];
  for (let i = marks.length - 1; i >= 0; i -= 1) {
    const place = findPlace(marks, i, placed, axis);
    // A label too long for the axis. In steps, no line can cross a label.
    if (!place)
      return marks.map((mark, row) => ({
        ...mark,
        ...extent(mark, true),
        row,
      }));
    placed.unshift({ ...marks[i], ...place });
  }
  return placed;
}

/**
 * @param {{ x: number; width: number }} mark
 * @param {boolean} before
 */
function extent({ x, width }, before) {
  const wide = width > 0 ? width + GAP : 0;
  return before
    ? { before, from: x - wide, to: x }
    : { before, from: x, to: x + wide };
}

/**
 * @param {ReadonlyArray<{ x: number; width: number }>} marks
 * @param {number} index
 * @param {ReadonlyArray<{ x: number } & PlacedMark>} placed The marks after it.
 * @param {number} axis
 * @returns {PlacedMark | undefined}
 */
function findPlace(marks, index, placed, axis) {
  const mark = marks[index];
  const sides = [extent(mark, false), extent(mark, true)].filter(
    (side) =>
      side.from >= 0 &&
      side.to <= axis + (side.before ? 0 : PAST_END) &&
      !marks.slice(0, index).some((other) => crosses(side, other)),
  );
  for (let row = 0; row < marks.length; row += 1) {
    const side = sides.find((one) =>
      placed.every(
        (other) =>
          !(other.row >= row && crosses(one, other)) &&
          !(other.row <= row && crosses(other, mark)) &&
          !(other.row === row && touches(one, other)),
      ),
    );
    if (side) return { ...side, row };
  }
  return undefined;
}

/**
 * @param {{ from: number; to: number }} label
 * @param {{ x: number }} line
 */
function crosses({ from, to }, { x }) {
  return x > from + 1 && x < to - 1;
}

/**
 * @param {Omit<PlacedMark, "row">} label
 * @param {PlacedMark} next The label of a later mark.
 */
function touches(label, next) {
  // Their lines are between a label before and one after.
  const apart = label.before && !next.before ? 0 : APART;
  return next.from < label.to + apart && next.to > label.from - apart;
}

/**
 * Whether a mark covers the label of a tick.
 *
 * @param {{ from: number; to: number }} tick
 * @param {ReadonlyArray<{ x: number } & PlacedMark>} marks
 */
export function isCovered(tick, marks) {
  return marks.some(
    ({ x, row, from, to }) =>
      (x > tick.from - APART && x < tick.to + APART) ||
      (row === 0 && from < tick.to + 2 * APART && to > tick.from - 2 * APART),
  );
}
