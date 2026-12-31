// @ts-check
import { writable } from "svelte/store";

/** @typedef {import("./code-search.js").CodeMatch} CodeMatch */

const SPECIAL = /[\\^$.*+?()[\]{}|]/g;

/** @type {typeof import("./code-search.js").findMatches} */
export function findMatches(lines, searchText, matchCase) {
  /** @type {CodeMatch[]} */
  const matches = [];
  if (searchText === "") return matches;
  // Lowercase text can be longer, which would move the columns.
  const pattern = new RegExp(
    searchText.replace(SPECIAL, "\\$&"),
    matchCase ? "gu" : "giu",
  );
  for (let i = 0; i < lines.length; i++) {
    for (const { 0: text, index } of lines[i].matchAll(pattern)) {
      const column = index + 1;
      matches.push({ line: i + 1, column, endColumn: column + text.length });
    }
  }
  return matches;
}

/** @type {typeof import("./code-search.js").matchFrom} */
export function matchFrom(matches, { line, column }) {
  const index = matches.findIndex(
    (match) =>
      match.line > line || (match.line === line && match.column >= column),
  );
  return index === -1 && matches.length > 0 ? 0 : index;
}

/** @type {typeof import("./code-search.js").partsByLine} */
export function partsByLine(matches, from, to) {
  /** @type {Map<number, Array<readonly [start: number, end: number]>>} */
  const parts = new Map();
  for (const { line, column, endColumn } of matches) {
    if (line <= from || line > to) continue;
    const part = /** @type {const} */ ([column - 1, endColumn - 1]);
    const same = parts.get(line);
    if (same) same.push(part);
    else parts.set(line, [part]);
  }
  return parts;
}

/** @type {typeof import("./code-search.js").replaceEdit} */
export function replaceEdit(lines, matches, insert, start, end) {
  /** @type {number[]} */
  const starts = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  const code = lines.join("\n");
  const ranges = matches.map(({ line, column, endColumn }) => [
    starts[line - 1] + column - 1,
    starts[line - 1] + endColumn - 1,
  ]);
  const from = ranges[0][0];
  const to = ranges[ranges.length - 1][1];

  let text = "";
  let last = from;
  for (const [a, b] of ranges) {
    text += code.slice(last, a) + insert;
    last = b;
  }

  /** @param {number} offset */
  const move = (offset) => {
    let added = 0;
    for (const [a, b] of ranges) {
      if (offset <= a) break;
      // Inside a match that is gone.
      if (offset < b) return a + added + insert.length;
      added += insert.length - (b - a);
    }
    return offset + added;
  };
  return { from, to, insert: text, start: move(start), end: move(end) };
}

/** @type {WeakMap<HTMLTextAreaElement, import("svelte/store").Writable<null | import("./code-search.js").CodeSearch>>} */
const searches = new WeakMap();

/** @type {typeof import("./code-search.js").codeSearchOf} */
export function codeSearchOf(field) {
  let search = searches.get(field);
  if (!search) {
    search = writable(null);
    searches.set(field, search);
  }
  return search;
}
