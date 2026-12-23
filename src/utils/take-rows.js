// @ts-check

/**
 * Take rows out, and remember the place of each one for `putRowsBack`.
 * @template {{ id: any }} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {ReadonlyArray<Row["id"]>} ids
 * @returns {{ left: Row[], removed: Array<import("./take-rows.js").RemovedRow<Row>> }}
 */
export function takeRows(rows, ids) {
  const taken = new Set(ids);
  /** @type {Row[]} */
  const left = [];
  /** @type {Array<import("./take-rows.js").RemovedRow<Row>>} */
  const removed = [];
  rows.forEach((row, index) => {
    if (taken.has(row.id)) removed.push({ row, index, after: rows[index - 1] });
    else left.push(row);
  });
  return { left, removed };
}

/**
 * Put rows from `takeRows` back: each after the row it came after, or at its
 * old index when that row is gone. Rows that arrived since stay.
 * @template {{ id: any }} Row
 * @param {ReadonlyArray<Row>} rows
 * @param {ReadonlyArray<import("./take-rows.js").RemovedRow<Row>>} removed
 * @returns {Row[]}
 */
export function putRowsBack(rows, removed) {
  const next = [...rows];
  for (const { row, index, after } of removed) {
    const previous = after ? next.findIndex(({ id }) => id === after.id) : -1;
    const fallback = after ? index : 0;
    next.splice(previous === -1 ? fallback : previous + 1, 0, row);
  }
  return next;
}
