// @ts-check
import { positionAt } from "../CodeEditor/code-text.js";
import { fuzzyMatch } from "../utils/fuzzy-match.js";

const WORD_BEFORE = /[\p{L}\p{N}_$]*$/u;
const WORD_AFTER = /^[\p{L}\p{N}_$]*/u;
const NUMBER = /^\p{N}/u;

/** A page can pass every name it knows. Typing on finds the rest. */
const MAX_ROWS = 100;

/** @type {typeof import("./code-hints.js").placeAt} */
export function placeAt(code, offset) {
  const { line, column } = positionAt(code, offset);
  const lineStart = offset - column + 1;
  const typed = code.slice(lineStart, offset);
  const word = WORD_BEFORE.exec(typed)?.[0] ?? "";
  const start = offset - word.length;
  return {
    code,
    before: code.slice(lineStart, start),
    word,
    line,
    column: column - word.length,
    start,
    end: offset,
  };
}

/** @type {typeof import("./code-hints.js").opensAt} */
export function opensAt(place, openAfter) {
  // In the middle of a word, the rest of it would stay behind.
  if (WORD_AFTER.exec(place.code.slice(place.end, place.end + 1))?.[0]) {
    return false;
  }
  if (place.word !== "") return !NUMBER.test(place.word);
  const last = place.before.at(-1);
  return last !== undefined && openAfter.includes(last);
}

/** @type {typeof import("./code-hints.js").rankHints} */
export function rankHints(items, word) {
  /** @type {Map<string, { isCode: boolean, hits: { item: typeof items[number], indices: number[], score: number }[] }>} */
  const byGroup = new Map();
  let isWritten = false;
  for (const item of items) {
    const { matched, score, indices } = fuzzyMatch(item.text, word);
    if (!matched) continue;
    if ((item.insertText ?? item.text) === word) isWritten = true;
    const { group = "" } = item;
    const isCode = typeof group === "object";
    const heading = isCode ? group.code : group;
    const hit = { item, indices, score };
    const same = byGroup.get(heading);
    if (same) same.hits.push(hit);
    else byGroup.set(heading, { isCode, hits: [hit] });
  }

  for (const { hits } of byGroup.values()) {
    hits.sort((a, b) => b.score - a.score);
  }
  const ranked = [...byGroup].sort(
    ([, a], [, b]) => b.hits[0].score - a.hits[0].score,
  );

  let index = 0;
  const groups = [];
  for (const [heading, { isCode, hits }] of ranked) {
    const rows = hits
      .slice(0, MAX_ROWS - index)
      .map(({ item, indices }) => ({ item, indices, index: index++ }));
    if (rows.length > 0) groups.push({ heading, isCode, rows });
  }
  return isWritten && index === 1 ? [] : groups;
}
