// @ts-check
/**
 * The parents to keep at the top of a scrolled tree, for `stickyParents`.
 */

const NONE = { rows: [], hidden: 0, lines: 0 };

/**
 * Lines the parents of a row take when it's the first row below them.
 * @param {number} depth
 * @param {number} max
 */
export function stickyLines(depth, max) {
  return Math.min(depth, max + 1);
}

/**
 * The nearest `max` parents of the first row that isn't covered, and how
 * many more are above them. Those take one line together.
 *
 * @template {{ depth: number }} Row
 * @param {object} options
 * @param {(index: number) => Row[]} options.getPathAt A row's parents from the
 * top level down, then the row; empty past the end.
 * @param {number} options.scrollTop
 * @param {number} options.itemHeight
 * @param {number} options.max
 * @returns {{ rows: Row[], hidden: number, lines: number }}
 */
export function getStickyParents({ getPathAt, scrollTop, itemHeight, max }) {
  if (scrollTop <= 0 || max < 1) return NONE;
  const first = Math.ceil(scrollTop / itemHeight);

  // Each line covers a row, and the row below it can have more parents.
  let lines = 0;
  let parents = getPathAt(first).slice(0, -1);
  while (stickyLines(parents.length, max) > lines) {
    lines++;
    const next = getPathAt(first + lines).slice(0, -1);
    if (stickyLines(next.length, max) < lines) {
      // The branch ends here: the lines also hold the parents of the row
      // after it, which come first.
      parents = parents.slice(0, lines);
      break;
    }
    parents = next;
  }
  if (lines === 0) return NONE;

  const hidden = lines > max ? parents.length - max : 0;
  return { rows: parents.slice(hidden), hidden, lines };
}
