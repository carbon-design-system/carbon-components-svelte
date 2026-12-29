// @ts-check
import { diffInline } from "../utils/diff-lines.js";

/**
 * Line-structured rendering for `CodeSnippet`: the pure parts, so the
 * component stays a thin shell and the copy rules can be tested alone.
 */

/** @typedef {"highlighted" | "added" | "removed"} LineKind */

const LINE_RANGE = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/;
const TRAILING_BREAK = /\n$/;
const LEADING_SPACES = /^ */;

/** The gutter's marker for a diff line. */
const MARKERS = { added: "+", removed: "-" };

/**
 * @typedef {object} CodeSegment
 * @property {number} start - Offset in the line.
 * @property {string} text
 * @property {boolean} changed - Whether the text differs from the line it replaces, or that replaces it.
 */

/**
 * @typedef {object} CodeRow
 * @property {number} position - Place in the snippet, from 0.
 * @property {string} text - The line's code, without its line break.
 * @property {CodeSegment[] | undefined} segments - The text in pieces, when a diff line's words differ from its pair's.
 * @property {boolean} eol - Whether a line break ends the line.
 * @property {number} indent - Leading spaces.
 * @property {string} gutter - The line number and diff marker, drawn by CSS.
 * @property {boolean} highlighted
 * @property {"added" | "removed" | undefined} change
 */

/**
 * Parse a line list such as `"2,4-6"` into line numbers. Anything that is
 * not a number or a range is skipped, and a line outside `min` to `max` is
 * dropped, so a stale list never throws.
 * @param {string | undefined} spec
 * @param {number} min
 * @param {number} max
 * @returns {Set<number>}
 */
export function parseLineRanges(spec, min, max) {
  /** @type {Set<number>} */
  const lines = new Set();
  if (!spec) return lines;
  for (const part of spec.split(",")) {
    const match = LINE_RANGE.exec(part);
    if (!match) continue;
    const from = Number(match[1]);
    const to = match[2] === undefined ? from : Number(match[2]);
    const [start, end] = from <= to ? [from, to] : [to, from];
    for (let line = Math.max(start, min); line <= Math.min(end, max); line++) {
      lines.add(line);
    }
  }
  return lines;
}

/**
 * Collapse sorted line numbers into runs.
 * @param {Iterable<number>} lines
 * @returns {Array<[number, number]>}
 */
export function toRuns(lines) {
  /** @type {Array<[number, number]>} */
  const runs = [];
  for (const line of [...lines].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1];
    if (last && line === last[1] + 1) last[1] = line;
    else runs.push([line, line]);
  }
  return runs;
}

/**
 * The default spoken description of a kind of line: "Lines 2, 4 to 6
 * highlighted."
 * @param {LineKind} kind
 * @param {Array<[number, number]>} runs
 * @returns {string}
 */
export function defaultLinesDescription(kind, runs) {
  const single = runs.length === 1 && runs[0][0] === runs[0][1];
  const list = runs
    .map(([from, to]) => (from === to ? `${from}` : `${from} to ${to}`))
    .join(", ");
  return `${single ? "Line" : "Lines"} ${list} ${kind}.`;
}

/**
 * Split `code` into lines, each keeping its line break so the rows' text
 * joins back to `code`. A trailing line break ends the last line instead of
 * starting an empty one, as in the unsplit snippet.
 * @param {string} code
 * @returns {string[]}
 */
export function splitLines(code) {
  const lines = code.split("\n");
  const last = lines.length - 1;
  for (let i = 0; i < last; i++) lines[i] += "\n";
  if (lines[last] === "" && last > 0) lines.pop();
  return lines;
}

/**
 * The diff change a line makes, by its first column: `+` adds, `-` removes,
 * and anything else (usually a space) is context.
 * @param {string} line
 * @returns {"added" | "removed" | undefined}
 */
function changeOf(line) {
  if (line.startsWith("+")) return "added";
  if (line.startsWith("-")) return "removed";
  return undefined;
}

/**
 * Split a line at the `[start, end, ...]` offsets of its changed words.
 * @param {string} text
 * @param {number[]} ranges
 * @returns {CodeSegment[]}
 */
function toSegments(text, ranges) {
  /** @type {CodeSegment[]} */
  const segments = [];
  let index = 0;
  for (let i = 0; i < ranges.length; i += 2) {
    const [start, end] = [ranges[i], ranges[i + 1]];
    if (start > index) {
      segments.push({
        start: index,
        text: text.slice(index, start),
        changed: false,
      });
    }
    segments.push({ start, text: text.slice(start, end), changed: true });
    index = end;
  }
  if (index < text.length) {
    segments.push({ start: index, text: text.slice(index), changed: false });
  }
  return segments;
}

/**
 * Pair each removed line with the added line in the same place after it, and
 * mark the words that differ.
 * @param {CodeRow[]} rows
 */
function markChangedWords(rows) {
  let index = 0;
  while (index < rows.length) {
    const removedAt = index;
    while (rows[index]?.change === "removed") index++;
    const addedAt = index;
    while (rows[index]?.change === "added") index++;
    const pairs = Math.min(addedAt - removedAt, index - addedAt);
    for (let i = 0; i < pairs; i++) {
      const removed = rows[removedAt + i];
      const added = rows[addedAt + i];
      const words = diffInline(removed.text, added.text);
      if (words?.old.length) {
        removed.segments = toSegments(removed.text, words.old);
      }
      if (words?.new.length) {
        added.segments = toSegments(added.text, words.new);
      }
    }
    if (index === removedAt) index++;
  }
}

/**
 * @typedef {object} BuildRowsOptions
 * @property {boolean} diff - Read the first column as a diff marker.
 * @property {boolean} numbers - Number the lines.
 * @property {number} start - The first line's number.
 * @property {number} [previousStart] - The first line's number before a diff's change. Defaults to `start`.
 * @property {string | undefined} highlight - Numbers of the lines to highlight.
 */

/**
 * Build the rows of a line-structured snippet. A diff's removed lines take
 * their numbers from the file before the change, the rest from the file
 * after it.
 * @param {string} code
 * @param {BuildRowsOptions} options
 */
export function buildRows(
  code,
  { diff, numbers, start, previousStart = start, highlight },
) {
  const lines = splitLines(code);
  const highlighted = parseLineRanges(
    highlight,
    start,
    start + lines.length - 1,
  );
  /** @type {Record<LineKind, number[]>} */
  const found = { highlighted: [], added: [], removed: [] };
  let current = start;
  let previous = previousStart;

  /** @type {CodeRow[]} */
  const rows = lines.map((line, position) => {
    const change = diff ? changeOf(line) : undefined;
    const number = change === "removed" ? previous : current;
    if (change !== "added") previous++;
    if (change !== "removed") current++;

    const isHighlighted = change !== "removed" && highlighted.has(number);
    if (isHighlighted) found.highlighted.push(number);
    if (change) found[change].push(number);

    const columns = [];
    if (numbers) columns.push(String(number));
    if (diff) columns.push((change && MARKERS[change]) || " ");

    const eol = line.endsWith("\n");
    const content = diff ? line.slice(1) : line;
    const text = eol ? content.replace(TRAILING_BREAK, "") : content;
    return {
      position,
      text,
      segments: undefined,
      eol,
      indent: LEADING_SPACES.exec(text)?.[0].length ?? 0,
      gutter: columns.join(" "),
      highlighted: isHighlighted,
      change,
    };
  });
  if (diff) markChangedWords(rows);

  return {
    rows,
    /** The widest number's length. */
    digits: String(Math.max(current, previous) - 1).length,
    /** @type {Record<LineKind, Array<[number, number]>>} */
    runs: {
      highlighted: toRuns(found.highlighted),
      added: toRuns(found.added),
      removed: toRuns(found.removed),
    },
  };
}

/**
 * The text a diff snippet copies. `"diff"` is `code` as written, markers
 * included. `"result"` is the text after the change: removed lines dropped,
 * and the marker column taken off the rest.
 * @param {string} code
 * @param {"diff" | "result"} mode
 * @returns {string}
 */
export function copyDiffText(code, mode) {
  if (mode === "diff") return code;
  const result = splitLines(code)
    .filter((line) => changeOf(line) !== "removed")
    .map((line) => line.slice(1))
    .join("");
  // A removed last line leaves the one before it with a line break the
  // source did not end on.
  return code.endsWith("\n") ? result : result.replace(TRAILING_BREAK, "");
}
