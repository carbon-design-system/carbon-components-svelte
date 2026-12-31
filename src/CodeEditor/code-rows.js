// @ts-check
import { BoundedFifoCache } from "../utils/bounded-fifo-cache.js";

/** @typedef {{ type: string | null; text: string }} CodeToken */
/** @typedef {(code: string, language: string) => ReadonlyArray<CodeToken> | undefined} Highlight */

/** Lines colored at a time. */
const BLOCK = 400;
const KEPT_BLOCKS = 20;
/** Lines drawn above and below the ones in view. */
const EXTRA = 20;
/** Lines to scroll before others are drawn. */
const STEP = 10;

const CLOSES = /^[})\]]/;

/**
 * The lines to draw, from 0.
 * @param {number} count
 * @param {number} top
 * @param {number} height
 * @param {number} lineHeight
 * @returns {[from: number, to: number]}
 */
export function linesInView(count, top, height, lineHeight) {
  const first = Math.min(count, Math.floor(top / lineHeight));
  const from = Math.floor(first / STEP) * STEP - EXTRA;
  const shown = Math.ceil(height / lineHeight / STEP + 1) * STEP;
  return [Math.max(0, from), Math.min(count, from + shown + 2 * EXTRA)];
}

/**
 * Where a block ends: at an empty line or a closing bracket, where a comment
 * or a string is rarely open.
 * @param {ReadonlyArray<string>} lines
 * @param {number} start
 */
function blockEnd(lines, start) {
  const most = Math.min(lines.length, start + BLOCK * 2);
  for (let end = start + BLOCK; end < most; end++) {
    if (lines[end - 1] === "" || CLOSES.test(lines[end - 1])) return end;
  }
  return most;
}

/**
 * @param {ReadonlyArray<CodeToken>} tokens
 * @returns {CodeToken[][]}
 */
function splitTokens(tokens) {
  /** @type {CodeToken[][]} */
  const lines = [[]];
  for (const { type, text } of tokens) {
    text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ type, text: part });
    });
  }
  return lines;
}

/**
 * Colors the lines in view. A key press colors its block again, not the file.
 */
export function createColors() {
  /** @type {Highlight | undefined} */
  let lastHighlight;
  let lastLanguage = "";
  /** @type {BoundedFifoCache<string, CodeToken[][]>} */
  let blocks = new BoundedFifoCache(KEPT_BLOCKS);

  /**
   * @param {ReadonlyArray<string>} lines
   * @param {Highlight | undefined} highlight
   * @param {string} language
   * @param {number} from
   * @param {number} to
   * @returns {Array<CodeToken[] | undefined>} The tokens of each line from `from`
   */
  return (lines, highlight, language, from, to) => {
    if (highlight !== lastHighlight || language !== lastLanguage) {
      blocks = new BoundedFifoCache(KEPT_BLOCKS);
      lastHighlight = highlight;
      lastLanguage = language;
    }
    /** @type {Array<CodeToken[] | undefined>} */
    const colored = [];
    if (!highlight) return colored;
    let start = 0;
    while (start < to) {
      const end = blockEnd(lines, start);
      if (end > from) {
        const code = lines.slice(start, end).join("\n");
        let block = blocks.get(code);
        if (!block) {
          block = splitTokens(highlight(code, language) ?? []);
          blocks.set(code, block);
        }
        for (let i = Math.max(from, start); i < Math.min(to, end); i++) {
          colored.push(block[i - start]);
        }
      }
      start = end;
    }
    return colored;
  };
}

/** @typedef {readonly [start: number, end: number]} Part */

/**
 * Cuts a line where its color changes, and around the marked parts and the
 * matches of a search.
 * @param {string} text
 * @param {ReadonlyArray<CodeToken> | undefined} tokens
 * @param {ReadonlyArray<Part>} marks
 * @param {ReadonlyArray<Part>} [matches]
 */
export function toSegments(text, tokens, marks, matches = []) {
  const cuts = [...marks, ...matches].flat();
  /**
   * @param {ReadonlyArray<Part>} parts
   * @param {number} at
   */
  const partAt = (parts, at) => parts.find(([a, b]) => a <= at && at < b);
  /** @type {Array<{ start: number; text: string; type: string | null; marked: boolean; match: Part | undefined }>} */
  const segments = [];
  let start = 0;
  // Tokens that don't join back to the line would show other text than the
  // field has.
  const isWhole = tokens?.map((token) => token.text).join("") === text;
  for (const token of isWhole && tokens ? tokens : [{ type: null, text }]) {
    const end = start + token.text.length;
    while (start < end) {
      const from = start;
      const to = Math.min(end, ...cuts.filter((cut) => cut > from));
      segments.push({
        start,
        text: text.slice(start, to),
        type: token.type,
        marked: partAt(marks, from) !== undefined,
        match: partAt(matches, from),
      });
      start = to;
    }
  }
  return segments;
}
