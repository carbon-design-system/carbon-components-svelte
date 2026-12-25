// @ts-check
import { diffSequence } from "./diff-lines.js";

// Whole words, with the marks inside them (`04:00`, `worker-fra-03`,
// `don't`), runs of space, and single marks.
const TOKEN =
  /[\p{L}\p{M}\p{N}_]+(?:[^\p{L}\p{M}\p{N}_\s][\p{L}\p{M}\p{N}_]+)*|\s+|[^\p{L}\p{M}\p{N}_\s]/gu;

// A text that keeps less than this share of its words is a new text: tints
// on most of it say nothing.
const MIN_SHARE_KEPT = 0.25;

/**
 * @param {string[]} tokens
 * @param {[start: number, end: number][]} ranges Changed tokens, ordered.
 */
function shareKept(tokens, ranges) {
  /** @param {string[]} words */
  const letters = (words) =>
    words.reduce((total, word) => total + word.trim().length, 0);
  const total = letters(tokens);
  if (total === 0) return 1;
  const changed = ranges.reduce(
    (sum, [start, end]) => sum + letters(tokens.slice(start, end)),
    0,
  );
  return (total - changed) / total;
}

/**
 * @param {string[]} tokens
 * @param {[start: number, end: number][]} ranges Changed tokens, ordered.
 */
function toRuns(tokens, ranges) {
  /** @type {import("./text-change.js").TextRun[]} */
  const runs = [];
  let length = 0;

  /**
   * @param {string} text
   * @param {boolean} changed
   */
  const push = (text, changed) => {
    if (!text) return;
    const last = runs[runs.length - 1];
    if (last?.changed === changed) last.text += text;
    else runs.push({ start: length, text, changed });
    length += text.length;
  };

  let index = 0;
  for (const [start, end] of ranges) {
    if (start === end) continue;
    const gap = tokens.slice(index, start).join("");
    // Changed words with only a space between them are one run.
    push(gap, index > 0 && !gap.trim());
    push(tokens.slice(start, end).join(""), true);
    index = end;
  }
  push(tokens.slice(index).join(""), false);
  return runs;
}

/**
 * @param {string} before
 * @param {string} after
 */
export function compareTexts(before, after) {
  const a = before.match(TOKEN) ?? [];
  const b = after.match(TOKEN) ?? [];
  const blocks = diffSequence(a, b, { maxCost: 512 });
  /** @type {[start: number, end: number][]} */
  const removed = blocks.map(({ aStart, aEnd }) => [aStart, aEnd]);
  /** @type {[start: number, end: number][]} */
  const added = blocks.map(({ bStart, bEnd }) => [bStart, bEnd]);
  const isRewritten =
    Math.max(shareKept(a, removed), shareKept(b, added)) < MIN_SHARE_KEPT;

  return {
    before: toRuns(a, isRewritten ? [] : removed),
    after: toRuns(b, isRewritten ? [] : added),
  };
}
