// @ts-check

/**
 * Text in `[from, to)` to replace with `insert`, and the selection after.
 * @typedef {{ from: number; to: number; insert: string; start: number; end: number }} CodeEdit
 */

/** @typedef {{ indent: "spaces" | "tabs"; tabSize: number }} IndentOptions */

/** @typedef {{ line: number; column: number }} CodePosition */

const LINE_BREAK = /\r\n?|\n/;
const LEADING_BLANK = /^[ \t]*/;
/** Where characters start to be two columns wide. */
const WIDE_FROM = 0x2e7f;

/** @type {Record<string, string>} */
const CLOSERS = { "{": "}", "[": "]", "(": ")" };

/**
 * The same lines that a `<textarea>` with `text` has.
 * @param {string} text
 */
export function toLines(text) {
  return text.split(LINE_BREAK);
}

/**
 * How many columns `text` takes, with each tab up to the next stop.
 * @param {string} text
 * @param {number} tabSize
 */
export function columnsOf(text, tabSize) {
  let columns = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 9) columns += tabSize - (columns % tabSize);
    else columns += code > WIDE_FROM ? 2 : 1;
  }
  return columns;
}

/**
 * @param {string} text
 * @param {number} offset
 * @returns {CodePosition}
 */
export function positionAt(text, offset) {
  let line = 1;
  let start = 0;
  let next = text.indexOf("\n");
  while (next !== -1 && next < offset) {
    line++;
    start = next + 1;
    next = text.indexOf("\n", start);
  }
  return { line, column: offset - start + 1 };
}

/**
 * The offset of a place, or of the nearest one that exists.
 * @param {ReadonlyArray<string>} lines
 * @param {number} line
 * @param {number} column
 */
export function offsetAt(lines, line, column) {
  const index = Math.min(Math.max(line, 1), lines.length) - 1;
  let offset = 0;
  for (let i = 0; i < index; i++) offset += lines[i].length + 1;
  return offset + Math.min(Math.max(column, 1) - 1, lines[index].length);
}

/**
 * @param {string} text
 * @param {number} offset
 */
function lineStartOf(text, offset) {
  return offset === 0 ? 0 : text.lastIndexOf("\n", offset - 1) + 1;
}

/** @param {IndentOptions} options */
function unitOf({ indent, tabSize }) {
  return indent === "tabs" ? "\t" : " ".repeat(tabSize);
}

/**
 * What Tab does, or Shift+Tab with `outdent`. A selection over several lines
 * moves each of them. `null` when nothing is left to outdent.
 * @param {string} text
 * @param {number} start
 * @param {number} end
 * @param {IndentOptions} options
 * @param {boolean} [outdent]
 * @returns {CodeEdit | null}
 */
export function indentEdit(text, start, end, options, outdent = false) {
  const from = lineStartOf(text, start);

  if (!outdent && !text.slice(start, end).includes("\n")) {
    const { indent, tabSize } = options;
    const column = columnsOf(text.slice(from, start), tabSize);
    const insert =
      indent === "tabs" ? "\t" : " ".repeat(tabSize - (column % tabSize));
    const caret = start + insert.length;
    return { from: start, to: end, insert, start: caret, end: caret };
  }

  // A last line that the selection only reaches the start of stays.
  const last = end > start && text[end - 1] === "\n" ? end - 1 : end;
  const lineEnd = text.indexOf("\n", last);
  const to = lineEnd === -1 ? text.length : lineEnd;
  const lines = text.slice(from, to).split("\n");
  const unit = unitOf(options);
  const spaces = new RegExp(`^(\t| {1,${options.tabSize}})`);
  const next = lines.map((line) => {
    if (outdent) return line.replace(spaces, "");
    return line && unit + line;
  });
  const insert = next.join("\n");
  if (insert === text.slice(from, to)) return null;

  /** @param {number} offset */
  const move = (offset) => {
    let before = from;
    let after = from;
    for (let i = 0; i < lines.length; i++) {
      const column = offset - before;
      if (column <= lines[i].length) {
        const added = next[i].length - lines[i].length;
        return after + (column === 0 ? 0 : Math.max(0, column + added));
      }
      before += lines[i].length + 1;
      after += next[i].length + 1;
    }
    return offset + insert.length - (to - from);
  };
  return { from, to, insert, start: move(start), end: move(end) };
}

/**
 * What Enter does: the new line keeps the indent, with one level more after an
 * opening bracket. Its closing bracket goes on a line of its own.
 * @param {string} text
 * @param {number} start
 * @param {number} end
 * @param {IndentOptions} options
 * @returns {CodeEdit}
 */
export function newLineEdit(text, start, end, options) {
  const before = text.slice(lineStartOf(text, start), start);
  const lead = LEADING_BLANK.exec(before)?.[0] ?? "";
  const closer = CLOSERS[before.trimEnd().slice(-1)];
  const inner = `\n${lead}${closer ? unitOf(options) : ""}`;
  const caret = start + inner.length;
  const insert = closer && text[end] === closer ? `${inner}\n${lead}` : inner;
  return { from: start, to: end, insert, start: caret, end: caret };
}
