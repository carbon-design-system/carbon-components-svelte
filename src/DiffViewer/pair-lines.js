// @ts-check

const WORD = /[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu;

/** The share of words that two versions of a line have in common at least. */
const ALIKE = 0.5;

/** A larger change is paired in order. 200 lines by 200 take about 5 ms. */
const MAX_COMBINATIONS = 40_000;

/** @typedef {{ counts: Map<string, number>; size: number }} Words */

/**
 * @param {string} text
 * @returns {Words}
 */
function countWords(text) {
  /** @type {Map<string, number>} */
  const counts = new Map();
  let size = 0;
  for (const [word] of text.matchAll(WORD)) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
    size++;
  }
  return { counts, size };
}

/**
 * The share of words two lines have in common, or 0 when it is too small.
 * @param {Words} a
 * @param {Words} b
 */
function likenessOf(a, b) {
  const size = a.size + b.size;
  if (2 * Math.min(a.size, b.size) < ALIKE * size) return 0;
  let same = 0;
  for (const [word, count] of a.counts) {
    same += Math.min(count, b.counts.get(word) ?? 0);
  }
  const share = size === 0 ? 0 : (2 * same) / size;
  return share >= ALIKE ? share : 0;
}

/**
 * Put each removed line of a change beside the added line it became, in the
 * order of both. The others stand beside each other from the top.
 * @param {ReadonlyArray<string>} removed
 * @param {ReadonlyArray<string>} added
 * @returns {import("./pair-lines.js").LinePair[]}
 */
export function pairLines(removed, added) {
  const n = removed.length;
  const m = added.length;
  /** @type {import("./pair-lines.js").LinePair[]} */
  const pairs = [];

  let i = 0;
  let j = 0;
  /**
   * @param {number} iEnd
   * @param {number} jEnd
   * @param {boolean} alike
   */
  const pairInOrder = (iEnd, jEnd, alike) => {
    while (i < iEnd || j < jEnd) {
      const both = i < iEnd && j < jEnd;
      pairs.push({
        removed: i < iEnd ? i++ : undefined,
        added: j < jEnd ? j++ : undefined,
        alike: alike && both,
      });
    }
  };

  if (n * m > MAX_COMBINATIONS) {
    pairInOrder(n, m, true);
    return pairs;
  }

  // The best sum of likeness from each pair of lines to the end.
  const a = removed.map(countWords);
  const b = added.map(countWords);
  const width = m + 1;
  const likeness = new Float64Array(n * m);
  const best = new Float64Array((n + 1) * width);
  for (let x = n - 1; x >= 0; x--) {
    for (let y = m - 1; y >= 0; y--) {
      const share = likenessOf(a[x], b[y]);
      likeness[x * m + y] = share;
      best[x * width + y] = Math.max(
        best[(x + 1) * width + y],
        best[x * width + y + 1],
        share && share + best[(x + 1) * width + y + 1],
      );
    }
  }

  let x = 0;
  let y = 0;
  while (x < n && y < m) {
    const share = likeness[x * m + y];
    const next = best[(x + 1) * width + y + 1];
    if (share && best[x * width + y] === share + next) {
      pairInOrder(x, y, false);
      pairInOrder(++x, ++y, true);
    } else if (best[(x + 1) * width + y] >= best[x * width + y + 1]) {
      x++;
    } else {
      y++;
    }
  }
  pairInOrder(n, m, false);
  return pairs;
}
