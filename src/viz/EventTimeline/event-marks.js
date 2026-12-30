// @ts-check

/** Between two marks, in pixels. */
const APART = 2;

/** @type {(mark: { from: number; to: number }) => number} */
const middleOf = ({ from, to }) => (from + to) / 2;

/**
 * Marks that would touch are one mark, in the middle of what it stands for.
 *
 * @template T
 * @param {ReadonlyArray<{ x: number; item: T }>} events By time.
 * @param {(count: number) => number} widthOf A mark for that many, in pixels.
 * @returns {import("./event-marks.d.ts").EventMark<T>[]}
 */
export function mergeEvents(events, widthOf) {
  /** @type {Array<{ from: number; to: number; items: T[] }>} */
  const marks = [];
  for (const { x, item } of events) {
    marks.push({ from: x, to: x, items: [item] });
    // A mark for many is wider, so it can reach the one before it too.
    for (let end = marks.length - 1; end > 0; end--) {
      const mark = marks[end];
      const before = marks[end - 1];
      const room =
        (widthOf(before.items.length) + widthOf(mark.items.length)) / 2 + APART;
      if (middleOf(mark) - middleOf(before) >= room) break;
      before.to = mark.to;
      before.items.push(...mark.items);
      marks.pop();
    }
  }
  return marks.map((mark) => ({ x: middleOf(mark), items: mark.items }));
}
