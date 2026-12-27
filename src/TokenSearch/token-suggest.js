// @ts-check
import { foldText } from "../utils/intl-search.js";
import { findFacet, findOption, tokenize } from "./token-text.js";

/**
 * @typedef {import("./token-text.js").FacetWords} FacetWords
 * @typedef {import("./token-suggest.js").Suggestion} Suggestion
 * @typedef {import("./token-suggest.js").Suggestions} Suggestions
 */

const NEEDS_QUOTES = /[\s,]/;

const DATE_WORDS = /** @type {const} */ ([
  ["today", "@today"],
  ["yesterday", "@yesterday"],
  ["last7Days", "@today-7d.."],
  ["last30Days", "@today-30d.."],
]);

/**
 * Where the typed letters are in a label: at the start of a word first.
 * @param {string} label
 * @param {string} typed - Folded
 */
function findMatch(label, typed) {
  if (typed === "") return { rank: 0, hit: null };
  const text = foldText(label);
  const starts = text.startsWith(typed) ? 0 : text.indexOf(` ${typed}`) + 1;
  const isStart = starts > 0 || text.startsWith(typed);
  const at = isStart ? starts : text.indexOf(typed);
  if (at < 0) return null;
  // Folding can change the length of a text, and then the places are off.
  const hit = text.length === label.length ? [at, at + typed.length] : null;
  return { rank: isStart ? 0 : 1, hit };
}

/**
 * @param {Array<Omit<Suggestion, "hit">>} rows
 * @param {string} prefix
 * @param {number} limit
 * @returns {Suggestion[]}
 */
function rankRows(rows, prefix, limit) {
  const typed = foldText(prefix);
  return rows
    .flatMap((row) => {
      const match =
        findMatch(row.label, typed.replaceAll("-", " ")) ??
        (foldText(row.word).includes(typed) ? { rank: 1, hit: null } : null);
      return match
        ? [{ rank: match.rank, row: { ...row, hit: match.hit } }]
        : [];
    })
    .sort((a, b) => a.rank - b.rank || (b.row.count ?? 0) - (a.row.count ?? 0))
    .slice(0, limit)
    .map(({ row }) => row);
}

/**
 * What can go where the caret is: a filter, or a value of one. `null` where
 * nothing helps, as in a number.
 * @param {string} text
 * @param {number} caret
 * @param {ReadonlyArray<FacetWords>} words
 * @param {{ counts?: import("../FilterPanel/filter-model.js").FacetCounts; limit: number; dateText: (id: "today" | "yesterday" | "last7Days" | "last30Days") => string }} options
 * @returns {Suggestions | null}
 */
export function suggestAt(text, caret, words, { counts, limit, dateText }) {
  const token = tokenize(text).find(
    ({ start, end }) => caret >= start && caret <= end,
  );
  const nameStart = token ? token.start + (token.negated ? 1 : 0) : caret;
  const nameEnd = token?.key ? nameStart + token.key.length : token?.end;

  if (!token?.key || caret <= (nameEnd ?? caret)) {
    if (caret < nameStart || text[nameStart] === '"') return null;
    const prefix = text.slice(nameStart, caret);
    const rows = words.map(({ facet, word }) => ({
      id: facet.key,
      label: facet.label,
      word: `${word}:`,
    }));
    return {
      name: "",
      prefix,
      start: nameStart,
      // The colon that is there goes with the name.
      end: token?.key ? (nameEnd ?? caret) + 1 : (nameEnd ?? caret),
      rows: rankRows(rows, prefix, limit),
      isName: true,
    };
  }

  const entry = findFacet(words, token.key);
  const piece = token.pieces.find(
    ({ start, end }) => caret >= start && caret <= end,
  );
  if (!entry || !piece) return null;
  const { facet, options } = entry;
  const prefix = text.slice(piece.start, caret).replace(/"/g, "");
  const context = {
    name: facet.label,
    prefix,
    start: piece.start,
    end: piece.end,
    isName: false,
  };
  if (facet.type === "date") {
    const rows = DATE_WORDS.map(([id, word]) => ({
      id,
      label: dateText(id),
      word,
    }));
    return { ...context, rows: rankRows(rows, prefix, limit) };
  }
  const others = new Set(
    token.pieces
      .filter((other) => other !== piece)
      .map((other) => findOption(options, other.text)),
  );
  const numbers = counts?.[facet.key];
  const rows = options
    .filter((option) => !others.has(option))
    .map(({ word, label, value }) => ({
      id: String(value),
      label,
      word,
      count: numbers ? (numbers[String(value)] ?? 0) : undefined,
    }));
  return { ...context, rows: rankRows(rows, prefix, limit) };
}

/**
 * The text with a suggestion in it, and where the caret goes.
 * @param {string} text
 * @param {Suggestions} suggestions
 * @param {Suggestion} row
 */
export function insertSuggestion(text, { start, end, isName }, { word }) {
  const quoted = NEEDS_QUOTES.test(word) ? `"${word}"` : word;
  const next = text.slice(end, end + 1);
  // After a value comes the next word, and after a name its value.
  const space = isName || (next !== "" && NEEDS_QUOTES.test(next)) ? "" : " ";
  const insert = quoted + space;
  const step = !isName && next === " " ? 1 : 0;
  return { insert, caret: start + insert.length + step };
}
