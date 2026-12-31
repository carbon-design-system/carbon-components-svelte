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
 * line is too close. Without room on either side it goes down a row.
 *
 * @template {{ x: number; width: number }} M
 * @param {ReadonlyArray<M>} marks In the order of the axis.
 * @param {number} axis Its width.
 * @param {number} [pastEnd]
 * @returns {Array<M & PlacedMark>}
 */
export function placeMarks(marks, axis, pastEnd = PAST_END) {
  const end = axis + pastEnd;
  return (
    placeInOrder(marks, end, true) ??
    placeInOrder(marks, end, false) ??
    inSteps(marks, end)
  );
}

/**
 * From one end to the other, so a line that goes down never crosses a label.
 *
 * @template {{ x: number; width: number }} M
 * @param {ReadonlyArray<M>} marks
 * @param {number} end How far a label may go.
 * @param {boolean} lastFirst
 * @returns {Array<M & PlacedMark> | undefined}
 */
function placeInOrder(marks, end, lastFirst) {
  const waiting = marks.slice();
  if (!lastFirst) waiting.reverse();
  /** @type {Array<M & PlacedMark>} */
  const placed = [];
  for (let mark = waiting.pop(); mark; mark = waiting.pop()) {
    const place = findPlace(mark, waiting, placed, end, lastFirst);
    if (!place) return undefined;
    placed.push({ ...mark, ...place });
  }
  return lastFirst ? placed.reverse() : placed;
}

/**
 * For a label too long for the axis. In steps, no line can cross a label. They
 * go to the side where less of them is past the end.
 *
 * @template {{ x: number; width: number }} M
 * @param {ReadonlyArray<M>} marks
 * @param {number} end
 * @returns {Array<M & PlacedMark>}
 */
function inSteps(marks, end) {
  /** @param {boolean} before */
  const past = (before) =>
    marks
      .map((mark) => extent(mark, before))
      .reduce(
        (sum, { from, to }) => sum + Math.max(0, -from) + Math.max(0, to - end),
        0,
      );
  const before = past(true) <= past(false);
  return marks.map((mark, index) => ({
    ...mark,
    ...extent(mark, before),
    row: before ? index : marks.length - 1 - index,
  }));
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
 * @param {{ x: number; width: number }} mark
 * @param {ReadonlyArray<{ x: number }>} waiting
 * @param {ReadonlyArray<{ x: number } & PlacedMark>} placed
 * @param {number} end
 * @param {boolean} lastFirst
 * @returns {PlacedMark | undefined}
 */
function findPlace(mark, waiting, placed, end, lastFirst) {
  const sides = [extent(mark, false), extent(mark, true)].filter(
    (side) =>
      side.from >= 0 &&
      side.to <= end &&
      !waiting.some((other) => crosses(side, other)),
  );
  for (let row = 0; row <= placed.length; row += 1) {
    const side = sides.find((one) =>
      placed.every(
        (other) =>
          !(other.row >= row && crosses(one, other)) &&
          !(other.row <= row && crosses(other, mark)) &&
          !(
            other.row === row &&
            (lastFirst ? touches(one, other) : touches(other, one))
          ),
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
 * @param {Omit<PlacedMark, "row">} next The label of a later mark.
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
