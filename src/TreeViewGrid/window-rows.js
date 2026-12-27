// @ts-check

/**
 * The places where rows can be left out, from top to bottom. Each has its own
 * key, so a gap that comes or goes never moves the row that holds focus.
 */
const GAPS = {
  start: Symbol("start"),
  afterKept: Symbol("after-kept"),
  beforeKept: Symbol("before-kept"),
  end: Symbol("end"),
};

/**
 * The rows to render: the ones in view, and `kept` wherever it is, since it
 * holds the focus or the tab stop. A symbol stands for the rows left out in
 * between, and `gaps` says how many.
 * @template Id
 * @param {ReadonlyArray<Id>} ids
 * @param {number} from
 * @param {number} to
 * @param {number} kept - An index, or -1.
 * @returns {{ keys: Array<Id | symbol>; gaps: Map<symbol, number> }}
 */
export function windowRows(ids, from, to, kept) {
  let start = from;
  let result = collect(ids, start, to, kept);
  // Zebra stripes count rows, so the first row in view stays on the odd or
  // the even side that it has in the whole list.
  while (start > 0 && (result.lead - start) % 2 !== 0) {
    start -= 1;
    result = collect(ids, start, to, kept);
  }
  return { keys: result.keys, gaps: result.gaps };
}

/**
 * @template Id
 * @param {ReadonlyArray<Id>} ids
 * @param {number} start
 * @param {number} end
 * @param {number} kept
 */
function collect(ids, start, end, kept) {
  /** @type {Array<Id | symbol>} */
  const keys = [];
  /** @type {Map<symbol, number>} */
  const gaps = new Map();
  let next = 0;

  /**
   * @param {symbol} key
   * @param {number} to
   */
  const skip = (key, to) => {
    if (to <= next) return;
    keys.push(key);
    gaps.set(key, to - next);
    next = to;
  };
  const keep = () => {
    keys.push(ids[kept]);
    next = kept + 1;
  };

  if (kept >= 0 && kept < start) {
    skip(GAPS.start, kept);
    keep();
    skip(GAPS.afterKept, start);
  } else {
    skip(GAPS.start, start);
  }
  const lead = keys.length;
  for (let i = start; i < end; i++) keys.push(ids[i]);
  next = Math.max(next, end);
  if (kept >= end && kept < ids.length) {
    skip(GAPS.beforeKept, kept);
    keep();
  }
  skip(GAPS.end, ids.length);
  return { keys, gaps, lead };
}
