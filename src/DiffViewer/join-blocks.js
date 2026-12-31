// @ts-check

/** @typedef {import("../utils/diff-lines.js").DiffBlock} DiffBlock */

/**
 * @param {DiffBlock} block
 * @param {number} by
 * @returns {DiffBlock}
 */
const move = ({ aStart, aEnd, bStart, bEnd }, by) => ({
  aStart: aStart + by,
  aEnd: aEnd + by,
  bStart: bStart + by,
  bEnd: bEnd + by,
});

/**
 * Join changes that stand apart only because an equal line between them, such
 * as an empty one, can be matched in two ways. git does the same. The number
 * of changed lines stays.
 * @param {ReadonlyArray<string>} a
 * @param {ReadonlyArray<string>} b
 * @param {ReadonlyArray<DiffBlock>} blocks
 * @returns {DiffBlock[]}
 */
export function joinBlocks(a, b, blocks) {
  /**
   * Whether an added or a removed run `by` lines further is the same diff.
   * @param {DiffBlock} block
   * @param {number} by
   */
  const canMove = ({ aStart, aEnd, bStart, bEnd }, by) => {
    const isAdded = aStart === aEnd;
    if (isAdded === (bStart === bEnd)) return false;
    const lines = isAdded ? b : a;
    const start = isAdded ? bStart : aStart;
    const end = isAdded ? bEnd : aEnd;
    for (let k = 0; k < Math.abs(by); k++) {
      const offset = by < 0 ? -1 - k : k;
      if (lines[start + offset] !== lines[end + offset]) return false;
    }
    return true;
  };

  /** @type {DiffBlock[]} */
  const out = [];
  for (const next of blocks) {
    let block = next;
    while (out.length > 0) {
      let last = out[out.length - 1];
      const gap = block.aStart - last.aEnd;
      if (canMove(block, -gap)) block = move(block, -gap);
      else if (canMove(last, gap)) last = move(last, gap);
      else break;
      out.pop();
      block = { ...block, aStart: last.aStart, bStart: last.bStart };
    }
    out.push(block);
  }
  return out;
}
