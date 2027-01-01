// @ts-check

import { joinBlocks } from "../DiffViewer/join-blocks.js";
import { diffSequence } from "../utils/diff-lines.js";

const LINE = /([^\n]*?)(\r?\n|$)/gy;

/** @typedef {import("./merge-texts.js").MergePart} MergePart */
/** @typedef {{ lines: string[]; endings: string[] }} Lines */

/**
 * @param {string} text
 * @returns {Lines}
 */
function readLines(text) {
  /** @type {Lines} */
  const read = { lines: [], endings: [] };
  for (const [all, line, ending] of text.matchAll(LINE)) {
    if (all === "") break;
    read.lines.push(line);
    read.endings.push(ending);
  }
  return read;
}

/** @param {string} text */
export const linesOf = (text) => readLines(text).lines;

/**
 * The line ending of most lines, or nothing for a text without one.
 * @param {Lines} read
 */
function commonEnding({ endings }) {
  const windows = endings.filter((ending) => ending === "\r\n").length;
  const unix = endings.filter((ending) => ending === "\n").length;
  if (windows + unix === 0) return undefined;
  return windows > unix ? "\r\n" : "\n";
}

/**
 * Whether the last line has an ending. An empty text can't say.
 * @param {Lines} read
 */
const endsWithBreak = ({ endings }) =>
  endings.length === 0 ? undefined : endings[endings.length - 1] !== "";

/**
 * @param {ReadonlyArray<string>} a
 * @param {ReadonlyArray<string>} b
 */
export const isSameLines = (a, b) =>
  a.length === b.length && a.every((line, i) => line === b[i]);

/**
 * The lines of two versions of a text, in the order of the merged one.
 * Changes that touch are one, as in git.
 * @param {string} base
 * @param {string} current
 * @param {string} incoming
 * @returns {import("./merge-texts.js").Merge}
 */
export function mergeLines(base, current, incoming) {
  const was = readLines(base);
  const a = readLines(current);
  const b = readLines(incoming);

  /** @param {Lines} side */
  const changesOf = ({ lines }) =>
    joinBlocks(was.lines, lines, diffSequence(was.lines, lines));
  const fromCurrent = changesOf(a);
  const fromIncoming = changesOf(b);

  /** @type {MergePart[]} */
  const parts = [];
  let baseAt = 0;
  let currentAt = 0;
  let incomingAt = 0;

  /**
   * @param {MergePart["kind"] | undefined} kind
   * @param {number} baseEnd
   * @param {number} currentEnd
   * @param {number} incomingEnd
   */
  const push = (kind, baseEnd, currentEnd, incomingEnd) => {
    const part = {
      base: was.lines.slice(baseAt, baseEnd),
      current: a.lines.slice(currentAt, currentEnd),
      incoming: b.lines.slice(incomingAt, incomingEnd),
      baseStart: baseAt,
      currentStart: currentAt,
      incomingStart: incomingAt,
    };
    const same = isSameLines(part.current, part.incoming);
    parts.push({ ...part, kind: kind ?? (same ? "both" : "conflict") });
    baseAt = baseEnd;
    currentAt = currentEnd;
    incomingAt = incomingEnd;
  };

  /** @param {number} baseEnd */
  const pushSame = (baseEnd) => {
    const count = baseEnd - baseAt;
    if (count > 0) {
      push("same", baseEnd, currentAt + count, incomingAt + count);
    }
  };

  let i = 0;
  let j = 0;
  while (i < fromCurrent.length || j < fromIncoming.length) {
    const startA = fromCurrent[i]?.aStart ?? Number.POSITIVE_INFINITY;
    const startB = fromIncoming[j]?.aStart ?? Number.POSITIVE_INFINITY;
    pushSame(Math.min(startA, startB));

    const firstA = i;
    const firstB = j;
    let end = baseAt;
    let growsA = 0;
    let growsB = 0;
    for (;;) {
      if (fromCurrent[i]?.aStart <= end) {
        const { aStart, aEnd, bStart, bEnd } = fromCurrent[i++];
        end = Math.max(end, aEnd);
        growsA += bEnd - bStart - (aEnd - aStart);
      } else if (fromIncoming[j]?.aStart <= end) {
        const { aStart, aEnd, bStart, bEnd } = fromIncoming[j++];
        end = Math.max(end, aEnd);
        growsB += bEnd - bStart - (aEnd - aStart);
      } else {
        break;
      }
    }
    const count = end - baseAt;
    const only =
      j === firstB ? "current" : i === firstA ? "incoming" : undefined;
    push(only, end, currentAt + count + growsA, incomingAt + count + growsB);
  }
  pushSame(was.lines.length);

  const breaks = [was, a, b].map(endsWithBreak);
  const [hadBreak, hasBreak = breaks[2] ?? hadBreak, incomingBreak = hasBreak] =
    breaks;
  return {
    parts,
    endings: a.endings,
    ending: commonEnding(a) ?? commonEnding(b) ?? commonEnding(was) ?? "\n",
    endsWithBreak: (hasBreak === hadBreak ? incomingBreak : hasBreak) ?? true,
  };
}

/**
 * The lines a part has without a choice. An open conflict has those of `base`.
 * @param {MergePart} part
 */
export const mergedLines = (part) =>
  part.kind === "conflict" || part.kind === "same"
    ? part.base
    : part.kind === "incoming"
      ? part.incoming
      : part.current;

/**
 * Lines that `current` has keep their endings. The others get its common one.
 * @param {import("./merge-texts.js").Merge} merge
 * @param {(part: MergePart, index: number) => ReadonlyArray<string>} linesOf
 */
export function joinParts({ parts, endings, ending, endsWithBreak }, linesOf) {
  /** @type {string[]} */
  const text = [];
  parts.forEach((part, index) => {
    const lines = linesOf(part, index);
    const isCurrent = part.kind === "same" || lines === part.current;
    lines.forEach((line, i) => {
      const own = isCurrent && endings[part.currentStart + i];
      text.push(line, own || ending);
    });
  });
  if (!endsWithBreak) text.pop();
  return text.join("");
}

/**
 * @param {string} base
 * @param {string} current
 * @param {string} incoming
 * @returns {import("./merge-texts.js").MergedTexts}
 */
export function mergeTexts(base, current, incoming) {
  const merge = mergeLines(base, current, incoming);
  /** @type {import("./merge-texts.js").MergeConflict[]} */
  const conflicts = [];
  let line = 1;
  for (const part of merge.parts) {
    if (part.kind === "conflict") {
      const { base, current, incoming } = part;
      conflicts.push({ line, base, current, incoming });
    }
    line += mergedLines(part).length;
  }
  return { result: joinParts(merge, mergedLines), conflicts };
}
