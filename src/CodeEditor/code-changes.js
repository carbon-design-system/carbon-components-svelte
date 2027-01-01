// @ts-check
import { joinBlocks } from "../DiffViewer/join-blocks.js";
import { diffSequence } from "../utils/diff-lines.js";

/** @typedef {{ kind: "added" | "changed" | "removed"; line: number; endLine: number }} CodeChange */

/**
 * An empty text has no lines, though a field shows one.
 * @param {ReadonlyArray<string>} lines
 */
const linesOf = (lines) => (lines.length === 1 && lines[0] === "" ? [] : lines);

/**
 * @param {ReadonlyArray<string> | undefined} saved
 * @param {ReadonlyArray<string>} lines
 * @returns {CodeChange[]}
 */
export function findChanges(saved, lines) {
  if (!saved) return [];
  const before = linesOf(saved);
  const after = linesOf(lines);
  const blocks = joinBlocks(before, after, diffSequence(before, after));
  return blocks.map(({ aStart, aEnd, bStart, bEnd }) => {
    if (bStart === bEnd) {
      return { kind: "removed", line: bStart, endLine: bStart };
    }
    const kind = aStart === aEnd ? "added" : "changed";
    return { kind, line: bStart + 1, endLine: bEnd };
  });
}

/**
 * The line that a step goes to. Nothing is above line 1.
 * @param {CodeChange} change
 */
export const lineOfChange = ({ line }) => Math.max(1, line);

/**
 * The change after or before a line, around at the ends.
 * @param {ReadonlyArray<CodeChange>} changes
 * @param {number} line
 * @param {1 | -1} by
 */
export function changeFrom(changes, line, by) {
  if (by === 1) {
    const next = changes.findIndex((change) => lineOfChange(change) > line);
    return next === -1 ? 0 : next;
  }
  const from = changes.findIndex((change) => lineOfChange(change) >= line);
  return from > 0 ? from - 1 : changes.length - 1;
}

/**
 * What to draw at the lines from `from` to `to`, both from 0.
 * @param {ReadonlyArray<CodeChange>} changes
 * @param {number} from
 * @param {number} to
 */
export function changeMarks(changes, from, to) {
  /** @type {Map<number, CodeChange["kind"]>} */
  const edges = new Map();
  /** @type {Set<number>} */
  const gaps = new Set();
  for (const { kind, line, endLine } of changes) {
    if (endLine < from || line > to) continue;
    if (kind === "removed") {
      gaps.add(line);
      continue;
    }
    for (let at = Math.max(line, from + 1); at <= Math.min(endLine, to); at++) {
      edges.set(at, kind);
    }
  }
  return { edges, gaps };
}
