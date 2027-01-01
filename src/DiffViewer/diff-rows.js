// @ts-check
import { columnsOf } from "../CodeEditor/code-text.js";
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
/** The `tab-size` in `css/_diff-viewer.scss`. */
const TAB_SIZE = 4;
const INDENT_OF_WORD = /^\s+(?=\S)/;
const INDENT = /^\s*/;
// Up to the first place in the word where a browser breaks by itself: after a
// hyphen or question mark before a letter.
const INDENT_AND_WORD = /^\s+(?:\S*?\w[-?]+(?=[A-Za-z])|\S+)/;
const CLOSES_OR_COMMENTS = /^\s*(?:[}\])/*@#]|--|<\/)/;
const OPENS = /\s*[{:([]\s*$/;

/**
 * @typedef {object} DiffRow
 * @property {number} index - Place in the whole diff, from 0.
 * @property {"added" | "removed" | undefined} change
 * @property {number | undefined} previousNumber - Line number before the change.
 * @property {number | undefined} number - Line number after the change.
 * @property {string} text
 * @property {number} indent - Columns before the first word.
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
 * @property {number | undefined} place - Row of a change's grid.
 */

/** @typedef {{ side: "old" | "new"; number: number; id?: string | number }} DiffDetail */

/**
 * @template {DiffDetail} Item
 * @typedef {{ old: Item[]; new: Item[] }} LineDetails
 */

/**
 * @template {DiffDetail} Item
 * @typedef {{ key: string } & (
 *   | { kind: "fold"; fold: DiffFold; isBelowDetails: boolean }
 *   | { kind: "code"; lines: DiffLine[] }
 *   | { kind: "details"; side: "old" | "new"; row: DiffRow; place: number | undefined; isFirst: boolean; items: { key: string | number; item: Item }[] }
 * )} DiffPart
 */

/**
 * @template {DiffDetail} Item
 * @typedef {object} DiffGroup
 * @property {number} index - The index of its first row, folded or not.
 * @property {DiffPart<Item>[]} parts
 */

/** @typedef {"LF" | "CRLF"} LineEnding */

/**
 * @typedef {{ kind: "binary" }
 *   | { kind: "lineEndings"; from: LineEnding; to: LineEnding }
 *   | { kind: "finalNewline"; added: boolean }} DiffNote
 */

/**
 * Columns before the first word.
 * @param {string} text
 */
export const indentOf = (text) =>
  columnsOf(INDENT_OF_WORD.exec(text)?.[0] ?? "", TAB_SIZE);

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
      indent: indentOf(text),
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
 * The details of each line, by the index of its row.
 * @template {DiffDetail} Item
 * @param {DiffRow[]} rows
 * @param {ReadonlyArray<Item>} details
 * @returns {Map<number, LineDetails<Item>>}
 */
export function placeDetails(rows, details) {
  /** @type {Map<number, LineDetails<Item>>} */
  const placed = new Map();
  if (details.length === 0) return placed;
  /** @type {Record<"old" | "new", Map<number | undefined, Item[]>>} */
  const byNumber = { old: new Map(), new: new Map() };
  for (const item of details) {
    const items = byNumber[item.side]?.get(item.number);
    if (items) items.push(item);
    else byNumber[item.side]?.set(item.number, [item]);
  }
  for (const { index, previousNumber, number } of rows) {
    const old = previousNumber && byNumber.old.get(previousNumber);
    const next = number && byNumber.new.get(number);
    if (old || next) placed.set(index, { old: old || [], new: next || [] });
  }
  return placed;
}

/**
 * Show the hidden runs that are too short for a fold.
 * @param {boolean[]} shown
 */
function showShortRuns(shown) {
  let from = 0;
  for (let i = 0; i <= shown.length; i++) {
    if (i < shown.length && !shown[i]) continue;
    if (i - from < MIN_FOLD) shown.fill(true, from, i);
    from = i + 1;
  }
}

/**
 * Fold the lines that are further than `context` lines from a change.
 * @param {DiffRow[]} rows
 * @param {number} context
 * @param {[from: number, to: number][]} opened - Rows that stay open. The
 * ones around a hidden line with details are added.
 * @param {Iterable<number>} [withDetails] - Rows that are never folded.
 * @returns {Array<DiffRow | DiffFold>}
 */
export function foldRows(rows, context, opened, withDetails = []) {
  const near = Math.max(0, context);
  const shown = rows.map(() => false);
  let change = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].change) change = i;
    if (i - change <= near) shown[i] = true;
  }
  change = Number.POSITIVE_INFINITY;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (rows[i].change) change = i;
    if (change - i <= near) shown[i] = true;
  }
  for (const [from, to] of opened) shown.fill(true, from, to);
  showShortRuns(shown);
  for (const index of withDetails) {
    if (shown[index]) continue;
    const from = Math.max(0, index - near);
    const to = Math.min(rows.length, index + near + 1);
    opened.push([from, to]);
    shown.fill(true, from, to);
  }
  showShortRuns(shown);

  /** @type {Array<DiffRow | DiffFold>} */
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    if (shown[i]) {
      out.push(rows[i]);
      continue;
    }
    const next = shown.indexOf(true, i);
    const to = next === -1 ? rows.length : next;
    const scope = to < rows.length ? findScope(rows, to) : "";
    out.push({ index: i, rows: rows.slice(i, to), scope });
    i = to - 1;
  }
  return out;
}

/**
 * Group the rows: each change, and each run of unchanged lines, is a grid
 * with both sides beside each other. The groups are the same in one column,
 * and whatever is folded, so that details keep their state.
 * @template {DiffDetail} Item
 * @param {Array<DiffRow | DiffFold>} rows
 * @param {boolean} split
 * @param {ReadonlyMap<number, LineDetails<Item>>} placed
 * @returns {DiffGroup<Item>[]}
 */
export function groupRows(rows, split, placed) {
  /** @type {{ index: number; rows: Array<DiffRow | DiffFold> }[]} */
  const groups = [];
  let start = 0;
  /** @type {boolean | undefined} */
  let wasChanged;
  for (const row of rows) {
    const changed = "change" in row && !!row.change;
    if (changed !== wasChanged) start = row.index;
    wasChanged = changed;
    // The lines of a change have their places in one grid.
    const index = changed
      ? start
      : row.index - ((row.index - start) % MAX_GRID_ROWS);
    const group = groups[groups.length - 1];
    if (group?.index === index) group.rows.push(row);
    else groups.push({ index, rows: [row] });
  }

  let isBelowDetails = false;
  return groups.map(({ index, rows }) => {
    // Details take a row of the grid below their line.
    /** @type {number[]} */
    const places = [];
    for (const row of rows) {
      if ("change" in row && row.change && placed.has(row.index)) {
        places[row.place] = 1;
      }
    }
    let above = 0;
    /** @type {number[]} */
    const shifts = [];
    for (let place = 1; place < places.length; place++) {
      shifts[place] = above;
      above += places[place] ?? 0;
    }
    /** @param {DiffRow} row */
    const placeOf = ({ change, place }) =>
      split && change ? place + (shifts[place] ?? above) : undefined;

    /** @type {DiffPart<Item>[]} */
    const parts = [];
    /** @type {Set<number | undefined>} */
    const taken = new Set();
    /** @type {DiffLine[] | undefined} */
    let lines;
    for (const row of rows) {
      if ("rows" in row) {
        const key = `fold ${row.index}`;
        parts.push({ kind: "fold", key, fold: row, isBelowDetails });
        lines = undefined;
        isBelowDetails = false;
        continue;
      }
      if (!lines) {
        lines = [];
        parts.push({ kind: "code", key: `code ${row.index}`, lines });
      }
      const place = placeOf(row);
      if (split && !row.change) {
        lines.push({ row, isTwin: true, key: `${row.index} twin`, place });
      }
      lines.push({ row, isTwin: false, key: `${row.index}`, place });
      isBelowDetails = false;

      const details = placed.get(row.index);
      if (!details) continue;
      const below = place && place + 1;
      let isFirst = !below || !taken.has(below);
      taken.add(below);
      for (const side of /** @type {const} */ (["old", "new"])) {
        if (details[side].length === 0) continue;
        parts.push({
          kind: "details",
          key: `${side} ${row.index}`,
          side,
          row,
          place: below,
          isFirst,
          items: details[side].map((item, i) => ({ key: item.id ?? i, item })),
        });
        isFirst = false;
      }
      lines = undefined;
      isBelowDetails = true;
    }
    return { index, parts };
  });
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
 * @property {boolean} indent - Whether it is in the indent.
 * @property {boolean} head - Whether it is in the start of the first word.
 */

/**
 * Cut a line where its color changes, at the words that differ, and after its
 * indent and the start of its first word: a row that wraps would break
 * between the two, and leave its number alone.
 * @param {Pick<DiffRow, "text" | "words">} row
 * @param {DiffToken[] | undefined} tokens
 * @returns {DiffSegment[]}
 */
export function toSegments(row, tokens) {
  /** @type {DiffSegment[]} */
  const segments = [];
  const indentEnd = INDENT_OF_WORD.exec(row.text)?.[0].length ?? 0;
  const headEnd = INDENT_AND_WORD.exec(row.text)?.[0].length ?? 0;
  let start = 0;
  let word = 0;
  for (const { type, text } of tokens ?? [{ type: null, text: row.text }]) {
    const end = start + text.length;
    while (start < end) {
      while (word < row.words.length && row.words[word + 1] <= start) word += 2;
      const [from = end, to = end] = row.words.slice(word, word + 2);
      const changed = from <= start;
      const indent = start < indentEnd;
      const head = !indent && start < headEnd;
      const cut = Math.min(
        end,
        changed ? to : from,
        indent ? indentEnd : head ? headEnd : end,
      );
      const part = row.text.slice(start, cut);
      segments.push({ start, text: part, type, changed, indent, head });
      start = cut;
    }
  }
  return segments;
}
