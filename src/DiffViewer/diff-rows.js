// @ts-check
import { diffInline, diffSequence } from "../utils/diff-lines.js";
import { joinBlocks } from "./join-blocks.js";
import { pairLines } from "./pair-lines.js";

/** A fold takes a row itself, so a shorter one saves little. */
const MIN_FOLD = 4;

/** Firefox puts all rows of a grid after the 10,000th in one place. */
export const MAX_GRID_ROWS = 9_000;

const LINE_BREAK = /\r\n|\n/;
const LINE_BREAKS = /\r\n|\n/g;
const FINAL_BREAK = /\n$/;
const LEADING_SPACES = /^ */;
const INDENT = /^\s*/;
const CLOSES_OR_COMMENTS = /^\s*(?:[}\])/*@#]|--|<\/)/;
const OPENS = /\s*[{:([]\s*$/;

/**
 * @typedef {object} DiffRow
 * @property {number} index - Place in the whole diff, from 0.
 * @property {"added" | "removed" | undefined} change
 * @property {number | undefined} previousNumber - Line number before the change.
 * @property {number | undefined} number - Line number after the change.
 * @property {string} text
 * @property {number} indent - Leading spaces.
 * @property {number[]} words - Offsets `[start, end, ...]` of the words that differ.
 * @property {number} place - Place in its change with both sides beside each other, from 1.
 */

/**
 * @typedef {object} DiffFold
 * @property {number} index - The index of its first row.
 * @property {DiffRow[]} rows
 * @property {string} scope - What the line after it belongs to, such as a class and a method.
 */

/**
 * @typedef {object} DiffLine
 * @property {DiffRow} row
 * @property {boolean} isTwin - The old side of an unchanged line.
 * @property {string} key
 */

/**
 * @typedef {object} DiffGroup
 * @property {number} index - The index of its first row.
 * @property {boolean} changed
 * @property {DiffLine[]} lines
 */

/** @typedef {"LF" | "CRLF"} LineEnding */

/**
 * @typedef {{ kind: "binary" }
 *   | { kind: "lineEndings"; from: LineEnding; to: LineEnding }
 *   | { kind: "finalNewline"; added: boolean }} DiffNote
 */

/**
 * @param {string} text
 * @returns {string[]}
 */
function splitLines(text) {
  const lines = text.split(LINE_BREAK);
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

/**
 * The line ending of most lines.
 * @param {string} text
 * @returns {LineEnding | undefined}
 */
function lineEndingOf(text) {
  const breaks = text.match(LINE_BREAKS);
  if (!breaks) return undefined;
  const windows = breaks.filter((lineBreak) => lineBreak === "\r\n").length;
  return windows * 2 > breaks.length ? "CRLF" : "LF";
}

/**
 * What two texts differ in besides their lines.
 * @param {string} before
 * @param {string} after
 * @returns {DiffNote[]}
 */
function findNotes(before, after) {
  /** @type {DiffNote[]} */
  const notes = [];
  const from = lineEndingOf(before);
  const to = lineEndingOf(after);
  if (from && to && from !== to) notes.push({ kind: "lineEndings", from, to });
  const added = FINAL_BREAK.test(after);
  if (before && after && FINAL_BREAK.test(before) !== added) {
    notes.push({ kind: "finalNewline", added });
  }
  return notes;
}

/** @param {string} text */
const isBinary = (text) => text.includes("\0");

/**
 * Compare two texts. A missing one is a file that is new or deleted.
 * @param {string | undefined} before
 * @param {string | undefined} after
 */
export function buildDiff(before, after) {
  /** @type {DiffRow[]} */
  const rows = [];
  const old = before ?? "";
  const next = after ?? "";
  if (isBinary(old) || isBinary(next)) {
    /** @type {DiffNote[]} */
    const notes = [{ kind: "binary" }];
    return { rows, added: 0, removed: 0, longest: 0, digits: 1, notes };
  }

  const a = splitLines(old);
  const b = splitLines(next);
  let i = 0;
  let j = 0;

  /**
   * @param {DiffRow["change"]} change
   * @param {string} text
   */
  const push = (change, text) => {
    rows.push({
      index: rows.length,
      change,
      previousNumber: change === "added" ? undefined : ++i,
      number: change === "removed" ? undefined : ++j,
      text,
      indent: LEADING_SPACES.exec(text)?.[0].length ?? 0,
      words: [],
      place: 1,
    });
  };

  let added = 0;
  let removed = 0;
  let longest = 0;
  const blocks = joinBlocks(a, b, diffSequence(a, b));
  for (const { aStart, aEnd, bStart, bEnd } of blocks) {
    while (i < aStart) push(undefined, a[i]);
    const first = rows.length;
    while (i < aEnd) push("removed", a[i]);
    while (j < bEnd) push("added", b[j]);

    const from = aEnd - aStart;
    const to = bEnd - bStart;
    removed += from;
    added += to;
    const pairs = pairLines(a.slice(aStart, aEnd), b.slice(bStart, bEnd));
    longest = Math.max(longest, pairs.length);
    pairs.forEach((pair, k) => {
      const was = rows[first + (pair.removed ?? Number.NaN)];
      const is = rows[first + from + (pair.added ?? Number.NaN)];
      if (was) was.place = k + 1;
      if (is) is.place = k + 1;
      if (!pair.alike) return;
      const words = diffInline(was.text, is.text);
      if (!words) return;
      was.words = words.old;
      is.words = words.new;
    });
  }
  while (i < a.length) push(undefined, a[i]);

  return {
    rows,
    added,
    removed,
    /** The most rows a change takes with both sides beside each other. */
    longest,
    /** The widest number's length. */
    digits: String(Math.max(a.length, b.length)).length,
    notes: findNotes(old, next),
  };
}

/**
 * What a line belongs to: the lines above it that are indented less, such as
 * a class and a method, from the outside in.
 * @param {DiffRow[]} rows
 * @param {number} index
 * @returns {string}
 */
export function findScope(rows, index) {
  let from = index;
  while (from < rows.length && !rows[from].text.trim()) from++;
  if (from === rows.length) return "";

  /** @param {string} text */
  const depthOf = (text) => INDENT.exec(text)?.[0].length ?? 0;
  /** @type {string[]} */
  const scope = [];
  let depth = depthOf(rows[from].text);
  for (let i = from - 1; i >= 0 && depth > 0; i--) {
    const { change, text } = rows[i];
    if (change === "removed" || !text.trim() || depthOf(text) >= depth) {
      continue;
    }
    if (CLOSES_OR_COMMENTS.test(text)) continue;
    depth = depthOf(text);
    scope.unshift(text.trim().replace(OPENS, ""));
  }
  return scope.join(" › ");
}

/**
 * Fold the lines that are further than `context` lines from a change.
 * @param {DiffRow[]} rows
 * @param {number} context
 * @param {ReadonlySet<number>} opened - Indexes of the folds to leave open.
 * @returns {Array<DiffRow | DiffFold>}
 */
export function foldRows(rows, context, opened) {
  /** @type {Array<DiffRow | DiffFold>} */
  const out = [];
  const near = Math.max(0, context);
  let shown = 0;

  /**
   * @param {number} from
   * @param {number} to
   */
  const fold = (from, to) => {
    const hidden = rows.slice(from, to);
    if (hidden.length < MIN_FOLD || opened.has(from)) {
      for (const row of hidden) out.push(row);
    } else if (hidden.length > 0) {
      const scope = to < rows.length ? findScope(rows, to) : "";
      out.push({ index: from, rows: hidden, scope });
    }
  };

  rows.forEach((row, i) => {
    if (!row.change) return;
    if (i >= shown) {
      const from = Math.max(shown, i - near);
      fold(shown, from);
      shown = from;
    }
    const to = Math.min(rows.length, i + near + 1);
    while (shown < to) out.push(rows[shown++]);
  });
  fold(shown, rows.length);
  return out;
}

/**
 * Group the rows between two folds. With both sides beside each other, each
 * change and each run of unchanged lines is a group.
 * @param {Array<DiffRow | DiffFold>} rows
 * @param {boolean} split
 * @returns {Array<DiffFold | DiffGroup>}
 */
export function groupRows(rows, split) {
  /** @type {Array<DiffFold | DiffGroup>} */
  const out = [];
  /** @type {DiffGroup | undefined} */
  let group;
  for (const row of rows) {
    if ("rows" in row) {
      group = undefined;
      out.push(row);
      continue;
    }
    const changed = !!row.change;
    // The lines of a change have their places in one grid.
    const isFull = !changed && !!group && group.lines.length >= MAX_GRID_ROWS;
    if (!group || (split && (group.changed !== changed || isFull))) {
      group = { index: row.index, changed, lines: [] };
      out.push(group);
    }
    if (split && !changed) {
      group.lines.push({ row, isTwin: true, key: `${row.index} twin` });
    }
    group.lines.push({ row, isTwin: false, key: `${row.index}` });
  }
  return out;
}

/**
 * @typedef {object} DiffToken
 * @property {string | null} type
 * @property {string} text
 */

/**
 * The tokens of each line of `text`.
 * @param {string | undefined} text
 * @param {((code: string, language: string) => ReadonlyArray<DiffToken> | undefined) | undefined} tokenize
 * @param {string} language
 * @returns {DiffToken[][]}
 */
export function tokenizeLines(text, tokenize, language) {
  // A tokenizer sees the same line breaks as the rows.
  const tokens = text && tokenize?.(text.replace(LINE_BREAKS, "\n"), language);
  if (!tokens) return [];
  /** @type {DiffToken[][]} */
  const lines = [[]];
  for (const token of tokens) {
    token.text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ type: token.type, text: part });
    });
  }
  return lines;
}

/**
 * @typedef {object} DiffSegment
 * @property {number} start - Offset in the line.
 * @property {string} text
 * @property {string | null} type - Syntax token type.
 * @property {boolean} changed
 */

/**
 * Cut a line where its color changes, and at the words that differ.
 * @param {DiffRow} row
 * @param {DiffToken[] | undefined} tokens
 * @returns {DiffSegment[]}
 */
export function toSegments(row, tokens) {
  /** @type {DiffSegment[]} */
  const segments = [];
  let start = 0;
  let word = 0;
  for (const { type, text } of tokens ?? [{ type: null, text: row.text }]) {
    const end = start + text.length;
    while (start < end) {
      while (word < row.words.length && row.words[word + 1] <= start) word += 2;
      const [from = end, to = end] = row.words.slice(word, word + 2);
      const changed = from <= start;
      const cut = Math.min(end, changed ? to : from);
      segments.push({ start, text: row.text.slice(start, cut), type, changed });
      start = cut;
    }
  }
  return segments;
}
