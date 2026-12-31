// @ts-check
const SKIPPED = /^(?:SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/;
const BLOCK =
  /^(?:ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|BR|CAPTION|DD|DIV|DL|DT|FIGCAPTION|FIGURE|FOOTER|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TD|TH|TR|UL)$/;
const SPACE = /\s/;

const TEXT_NODE = 3;
const ELEMENT_NODE = 1;

/**
 * @typedef {import("./text-index.js").TextIndex} TextIndex
 * @typedef {import("./text-index.js").TextRun} TextRun
 */

/**
 * @param {Node} root
 * @returns {TextIndex}
 */
export function createTextIndex(root) {
  /** @type {TextRun[]} */
  const runs = [];
  let text = "";
  /** What stands before the next character: nothing, a space or a new line. */
  let gap = "";

  /** @param {Text} node */
  function readText(node) {
    const { data } = node;
    let from = 0;
    while (from < data.length) {
      if (SPACE.test(data[from])) {
        gap ||= " ";
        from++;
        continue;
      }
      let to = from + 1;
      while (to < data.length && !SPACE.test(data[to])) to++;
      if (text) text += gap;
      gap = "";
      runs.push({ start: text.length, node, offset: from, length: to - from });
      text += data.slice(from, to);
      from = to;
    }
  }

  /** @param {Node} parent */
  function read(parent) {
    for (const child of parent.childNodes) {
      if (child.nodeType === TEXT_NODE) readText(/** @type {Text} */ (child));
      if (child.nodeType !== ELEMENT_NODE) continue;
      const { tagName } = /** @type {Element} */ (child);
      if (SKIPPED.test(tagName)) continue;
      const isBlock = BLOCK.test(tagName);
      if (isBlock) gap = "\n";
      read(child);
      if (isBlock) gap = "\n";
    }
  }

  read(root);
  return { text, runs };
}

/**
 * The first run that ends after `offset`, or the number of runs.
 * @param {ReadonlyArray<TextRun>} runs
 * @param {(run: TextRun) => boolean} isPast
 */
function findRun(runs, isPast) {
  let low = 0;
  let high = runs.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (isPast(runs[middle])) high = middle;
    else low = middle + 1;
  }
  return low;
}

/**
 * @param {TextIndex} index
 * @param {number} start
 * @param {number} end
 * @returns {Range | null}
 */
export function toDomRange({ runs }, start, end) {
  const firstAt = findRun(runs, (run) => run.start + run.length > start);
  const nextAt = findRun(runs, (run) => run.start >= end);
  const first = runs[firstAt];
  const last = runs[nextAt - 1];
  if (!first || !last || last.start < first.start) return null;
  const range = first.node.ownerDocument.createRange();
  const previous = runs[firstAt - 1];
  if (start < first.start && previous)
    range.setStart(previous.node, previous.offset + previous.length);
  else range.setStart(first.node, first.offset + start - first.start);
  const next = runs[nextAt];
  if (end > last.start + last.length && next)
    range.setEnd(next.node, next.offset);
  else
    range.setEnd(
      last.node,
      last.offset + Math.min(last.length, end - last.start),
    );
  return range;
}

/**
 * @param {TextIndex} index
 * @param {Range} range
 */
export function toTextRange({ text, runs }, range) {
  const first =
    runs[
      findRun(
        runs,
        ({ node, offset, length }) =>
          range.comparePoint(node, offset + length) >= 0 &&
          !isBefore(range, node, offset + length),
      )
    ];
  if (!first) return { start: text.length, end: text.length };
  const last =
    runs[findRun(runs, ({ node, offset }) => isAfter(range, node, offset)) - 1];
  if (!last || last.start < first.start)
    return { start: first.start, end: first.start };
  const startsInside =
    range.startContainer === first.node && range.startOffset > first.offset;
  const endsInside =
    range.endContainer === last.node &&
    range.endOffset < last.offset + last.length;
  return {
    start: startsInside
      ? first.start + range.startOffset - first.offset
      : first.start,
    end: endsInside
      ? last.start + range.endOffset - last.offset
      : last.start + last.length,
  };
}

/**
 * Whether a point is at or before the start of the range.
 * @param {Range} range
 * @param {Node} node
 * @param {number} offset
 */
function isBefore(range, node, offset) {
  return (
    range.comparePoint(node, offset) < 0 ||
    (range.startContainer === node && range.startOffset === offset)
  );
}

/**
 * Whether a point is at or after the end of the range.
 * @param {Range} range
 * @param {Node} node
 * @param {number} offset
 */
function isAfter(range, node, offset) {
  return (
    range.comparePoint(node, offset) > 0 ||
    (range.endContainer === node && range.endOffset === offset)
  );
}
