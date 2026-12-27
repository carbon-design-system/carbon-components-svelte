// @ts-check
// Filters as one line of text, and back: `status:held,rejected amount:10..50
// -bank:halden printer`. A comma is "or", a space is "and". Nothing throws: a
// part that isn't understood filters nothing and is listed in `problems`.
import { closeRange, rangeFilter } from "../DataTable/column-filters.js";
import { optionLabel, optionValues } from "../FilterPanel/filter-model.js";
import { foldText } from "../utils/intl-search.js";

/**
 * @typedef {import("../DataTable/column-filters.js").DataTableFilter} DataTableFilter
 * @typedef {import("../FilterPanel/filter-model.js").Facet} Facet
 * @typedef {import("../FilterPanel/filter-model.js").FacetOption} FacetOption
 * @typedef {import("./token-text.js").FacetWords} FacetWords
 * @typedef {import("./token-text.js").OptionWord} OptionWord
 * @typedef {import("./token-text.js").ParsedText} ParsedText
 * @typedef {import("./token-text.js").TextProblem} TextProblem
 * @typedef {import("./token-text.js").Token} Token
 * @typedef {import("./token-text.js").TokenPiece} TokenPiece
 */

const KEY = /^(-?)([\p{L}_][\p{L}\p{N}_.-]*):(?!\/\/)/u;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const RELATIVE_DATE =
  /^@(today|yesterday|tomorrow)(?:([+-])(\d{1,4})([dwmy]))?$/i;
const NUMBER = /^[+-]?\d+(?:\.\d+)?$/;
const RANGE = "..";
const CONTAINS = ".contains";
const OR = "OR";
const SPACE = /\s/;
const PIECE_END = /[\s,]/;
const COMPARISON = /^([<>])=?(.+)$/;
const DASHED_RANGE = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/;

/**
 * A label as one word: "In progress" is `in-progress`, and "Amount, €" is
 * `amount`.
 * @param {string} label
 */
const toWord = (label) =>
  label
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_.]+/gu, "-")
    .replace(/^-|-$/g, "");

/**
 * What people write for each facet and each of its options.
 * @param {ReadonlyArray<Facet>} facets
 * @returns {FacetWords[]}
 */
export function facetWords(facets) {
  /** @type {Set<string>} */
  const names = new Set();
  return facets.map((facet) => {
    const word = freeWord(toWord(facet.label), facet.key, names);
    /** @type {Set<string>} */
    const taken = new Set();
    /** @type {OptionWord[]} */
    const options = [];
    /** @param {ReadonlyArray<FacetOption>} list */
    const add = (list) => {
      for (const option of list) {
        const label = optionLabel(option);
        options.push({
          word: freeWord(toWord(label), String(option.value), taken),
          label,
          value: option.value,
          values: optionValues(option),
        });
        add(option.children ?? []);
      }
    };
    if ("options" in facet) add(facet.options ?? []);
    return { facet, word, options };
  });
}

/**
 * The word, or the value itself when the word is empty or another has it.
 * @param {string} word
 * @param {string} value
 * @param {Set<string>} taken
 */
function freeWord(word, value, taken) {
  const free = word === "" || taken.has(word) ? value : word;
  taken.add(free);
  return free;
}

/**
 * Read a value from `from` up to the next space or comma outside quotes.
 * @param {string} text
 * @param {number} from
 * @returns {TokenPiece}
 */
function readPiece(text, from) {
  let value = "";
  let isQuoted = false;
  let hadQuotes = false;
  let at = from;
  for (; at < text.length; at++) {
    const char = text[at];
    if (char === '"') {
      isQuoted = !isQuoted;
      hadQuotes = true;
    } else if (!isQuoted && PIECE_END.test(char)) break;
    else value += char;
  }
  return { text: value, start: from, end: at, quoted: hadQuotes };
}

/**
 * The words and filters of a text, with their places.
 * @param {string} text
 * @returns {Token[]}
 */
export function tokenize(text) {
  /** @type {Token[]} */
  const tokens = [];
  let at = 0;
  while (at < text.length) {
    if (SPACE.test(text[at])) {
      at += 1;
      continue;
    }
    const start = at;
    const [name, sign = "", key] = KEY.exec(text.slice(at)) ?? [];
    /** @type {TokenPiece[]} */
    const pieces = [];
    at += name?.length ?? 0;
    for (;;) {
      const piece = readPiece(text, at);
      pieces.push(piece);
      at = piece.end;
      if (text[at] !== ",") break;
      at += 1;
    }
    tokens.push({ start, end: at, key, negated: sign === "-", pieces });
  }
  return tokens;
}

/** @param {string} text @param {Token} token */
const plainText = (text, { start, end }) =>
  text.slice(start, end).replace(/"/g, "");

/** @param {number} part */
const twoDigits = (part) => String(part).padStart(2, "0");

/**
 * The day of a date such as `2026-12-18`, `@today`, `@yesterday` or
 * `@today-7d`, or `null` for another text. A month before March 31 is the last
 * day of February.
 * @param {string} text
 * @param {Date} now
 * @returns {string | null}
 */
function resolveDate(text, now) {
  const iso = ISO_DATE.exec(text);
  if (iso) {
    const time = Date.parse(text);
    return !Number.isNaN(time) && new Date(time).toISOString().startsWith(text)
      ? text
      : null;
  }
  const relative = RELATIVE_DATE.exec(text);
  if (!relative) return null;
  const [, base, sign, amount = "0", unit = "d"] = relative;
  const shift = { today: 0, yesterday: -1, tomorrow: 1 }[base.toLowerCase()];
  const steps = Number(amount) * (sign === "-" ? -1 : 1);
  const day = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + (shift ?? 0),
  );
  const length = { d: 1, w: 7 }[unit.toLowerCase()];
  if (length) day.setDate(day.getDate() + steps * length);
  else {
    const date = day.getDate();
    day.setDate(1);
    day.setMonth(
      day.getMonth() + steps * (unit.toLowerCase() === "y" ? 12 : 1),
    );
    const last = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
    day.setDate(Math.min(date, last));
  }
  return `${day.getFullYear()}-${twoDigits(day.getMonth() + 1)}-${twoDigits(day.getDate())}`;
}

/**
 * How many letters to add, drop, change or swap to get from one word to the
 * other.
 * @param {string} a
 * @param {string} b
 */
function distance(a, b) {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows.push([i]);
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      let least = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + change,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        least = Math.min(least, rows[i - 2][j - 2] + 1);
      }
      rows[i].push(least);
    }
  }
  return rows[a.length][b.length];
}

const MIN_START = 3;

/**
 * The word that a mistyped one is most likely to be.
 * @param {string} typed
 * @param {ReadonlyArray<string>} words
 * @returns {string | undefined}
 */
function nearestWord(typed, words) {
  const text = foldText(typed);
  const limit = Math.min(2, Math.floor(text.length / 3));
  let nearest;
  let fewest = limit + 1;
  for (const word of words) {
    const folded = foldText(word);
    const isStart = text.length >= MIN_START && folded.startsWith(text);
    const steps = isStart ? 0 : distance(text, folded);
    if (steps < fewest) {
      fewest = steps;
      nearest = word;
    }
  }
  return nearest;
}

/**
 * @param {ReadonlyArray<FacetWords>} words
 * @param {string} key
 */
export const findFacet = (words, key) =>
  words.find(
    ({ word, facet }) =>
      foldText(word) === foldText(key) || foldText(facet.key) === foldText(key),
  );

/**
 * The option that a text names.
 * @param {ReadonlyArray<OptionWord>} options
 * @param {string} typed
 */
export function findOption(options, typed) {
  // Folding drops the marks that tell some options apart (カス, ガス), so
  // look for the text as written first.
  for (const fold of [normalize, foldText]) {
    const text = fold(typed);
    const option =
      options.find(({ word }) => fold(word) === text) ??
      options.find(
        ({ label, value }) =>
          fold(String(value)) === text || fold(label) === text,
      );
    if (option) return option;
  }
}

/** @param {string} text */
const normalize = (text) => text.normalize("NFC").toLowerCase();

/**
 * Both ends of a range as written, or `null` for a text with no `..`.
 * @param {string} text
 */
function splitRange(text) {
  const at = text.indexOf(RANGE);
  return at < 0 ? null : [text.slice(0, at), text.slice(at + RANGE.length)];
}

/**
 * A range written in another way: `<50`, `>=50` or `10-50`.
 * @param {string} text
 */
function rangeOfOther(text) {
  const [, sign, end] = COMPARISON.exec(text) ?? [];
  if (sign) return sign === ">" ? `${end}${RANGE}` : `${RANGE}${end}`;
  const [, from, to] = DASHED_RANGE.exec(text) ?? [];
  return from ? `${from}${RANGE}${to}` : undefined;
}

/**
 * @param {Facet} facet
 * @param {string} text
 * @param {Date} now
 * @returns {DataTableFilter | null}
 */
function readRange(facet, text, now) {
  /** @param {string} end @returns {string | number | null} */
  const read = (end) => {
    if (end === "") return "";
    if (facet.type === "date") return resolveDate(end, now);
    return NUMBER.test(end) ? Number(end) : null;
  };
  const [from, to] = (splitRange(text) ?? [text, text]).map(read);
  if (from === null || to === null) return null;
  return from === to && from !== ""
    ? { key: facet.key, op: "eq", values: [from] }
    : rangeFilter(facet.key, from, to);
}

/**
 * The filter of one part, or what is wrong with it.
 * @param {FacetWords} entry
 * @param {Token} token
 * @param {boolean} contains
 * @param {Date} now
 * @returns {{ filter: DataTableFilter } | { problem: { code: import("./token-text.js").TextProblemCode; value?: string; at?: TokenPiece; fix?: string; fixName?: string } }}
 */
function readFilter({ facet, options }, token, contains, now) {
  const pieces = token.pieces.filter(({ text, quoted }) => text || quoted);
  if (pieces.length === 0) return { problem: { code: "missingValue" } };
  const { key } = facet;
  if (contains) {
    return {
      filter: { key, op: "contains", values: pieces.map(({ text }) => text) },
    };
  }
  if (facet.type === "number" || facet.type === "date") {
    const [piece] = pieces;
    const filter =
      pieces.length === 1 ? readRange(facet, piece.text, now) : null;
    if (filter) return { filter };
    const other = rangeOfOther(piece.text);
    const fix =
      other && pieces.length === 1 && readRange(facet, other, now)
        ? other
        : undefined;
    return {
      problem: {
        code: facet.type === "date" ? "notDate" : "notNumber",
        at: piece,
        fix,
      },
    };
  }
  /** @type {DataTableFilter["values"][number][]} */
  const values = [];
  for (const piece of pieces) {
    const option = findOption(options, piece.text);
    if (option) values.push(...option.values);
    else if (options.length === 0) values.push(piece.text);
    else {
      const near = nearestWord(
        piece.text,
        options.map(({ word }) => word),
      );
      return {
        problem: {
          code: "unknownValue",
          value: piece.text,
          at: piece,
          fix: near === undefined ? undefined : quoteValue(near),
          fixName: options.find(({ word }) => word === near)?.label,
        },
      };
    }
  }
  return { filter: { key, op: "eq", values: [...new Set(values)] } };
}

/**
 * The filters in a text, its other words, and what isn't understood.
 * @param {string} text
 * @param {ReadonlyArray<FacetWords>} words
 * @param {Date} [now] - What `@today` is
 * @returns {ParsedText}
 */
export function parseText(text, words, now) {
  const tokens = tokenize(text);
  /** @type {ParsedText} */
  const parsed = { filters: [], query: "", parts: [], problems: [] };
  /** @type {string[]} */
  const query = [];
  /** @param {string} insert @param {number} start @param {number} end */
  const replaced = (insert, start, end) =>
    text.slice(0, start) + insert + text.slice(end);

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const { start, end, key, negated } = token;
    const before = tokens[i - 1];
    const after = tokens[i + 1];
    const entryOf = (/** @type {Token | undefined} */ other) =>
      other?.key ? findFacet(words, other.key) : undefined;

    if (
      text.slice(start, end) === OR &&
      entryOf(before) &&
      entryOf(before) === entryOf(after) &&
      !before.negated &&
      !after.negated
    ) {
      const value = text.slice(after.pieces[0].start, after.end);
      parsed.parts.push({ start, end: after.end, known: false });
      parsed.problems.push({
        code: "commaIsOr",
        name: "",
        value: "",
        start,
        end: after.end,
        fix: replaced(`,${value}`, before.end, after.end),
        fixName: `${text.slice(before.start, before.end)},${value}`,
      });
      i += 1;
      continue;
    }
    if (!key) {
      query.push(plainText(text, token));
      continue;
    }

    const contained = key.endsWith(CONTAINS)
      ? findFacet(words, key.slice(0, -CONTAINS.length))
      : undefined;
    const entry = findFacet(words, key) ?? contained;
    const hasValue = token.pieces.some(({ text, quoted }) => text || quoted);
    const keyStart = start + (negated ? 1 : 0);
    if (!entry) {
      // "Re: invoice" is a text with a colon, and "regoin:oslo" a mistake.
      const near = hasValue
        ? nearestWord(
            key,
            words.map(({ word }) => word),
          )
        : undefined;
      if (near === undefined) {
        query.push(plainText(text, token));
        continue;
      }
      parsed.parts.push({ start, end, known: false });
      parsed.problems.push({
        code: "unknownFilter",
        name: key,
        value: "",
        start,
        end,
        fix: replaced(near, keyStart, keyStart + key.length),
        fixName: near,
      });
      continue;
    }

    parsed.parts.push({ start, end, known: true });
    const read = readFilter(
      entry,
      token,
      entry === contained,
      now ?? new Date(),
    );
    if ("filter" in read) {
      parsed.filters.push(
        negated ? { ...read.filter, negated: true } : read.filter,
      );
      continue;
    }
    const { code, value = "", at, fix, fixName = fix } = read.problem;
    parsed.problems.push({
      code,
      name: entry.facet.label,
      value,
      start,
      end,
      fix:
        at && fix !== undefined ? replaced(fix, at.start, at.end) : undefined,
      fixName,
    });
  }
  parsed.query = query.join(" ");
  return parsed;
}

/** @param {string} value */
function quoteValue(value) {
  const text = value.replace(/"/g, "");
  return text === "" || PIECE_END.test(text) ? `"${text}"` : text;
}

/**
 * The words for the values of a filter. In a tree, an option stands for all
 * below it.
 * @param {FacetWords} entry
 * @param {DataTableFilter["values"]} values
 */
function wordsOf({ options }, values) {
  const left = new Set(values.map(String));
  /** @type {string[]} */
  const found = [];
  for (const { word, values: own } of options) {
    if (!own.every((value) => left.has(String(value)))) continue;
    for (const value of own) left.delete(String(value));
    found.push(word);
  }
  return [...found, ...left].map(quoteValue).join(",");
}

/**
 * Filters and words as text. It leaves out a filter without a facet.
 * @param {ReadonlyArray<FacetWords>} words
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @param {string} [query]
 * @returns {string}
 */
export function formatText(words, filters, query = "") {
  const parts = filters.flatMap((filter) => {
    const entry = words.find(({ facet }) => facet.key === filter.key);
    const { op, values, negated } = closeRange(filter);
    if (!entry || values.length === 0) return [];
    const list = {
      eq: () => wordsOf(entry, values),
      contains: () =>
        values.map((value) => quoteValue(String(value))).join(","),
      gte: () => `${values[0]}${RANGE}`,
      lte: () => `${RANGE}${values[0]}`,
      between: () => values.join(RANGE),
    }[op]();
    const suffix = op === "contains" ? CONTAINS : "";
    return [`${negated ? "-" : ""}${entry.word}${suffix}:${list}`];
  });
  // Words that would read as a filter are written in quotes.
  const isPlain = parseText(query, words).parts.length === 0;
  return [...parts, isPlain ? query : quoteAll(query)]
    .filter(Boolean)
    .join(" ");
}

/** @param {string} query */
const quoteAll = (query) => `"${query.replace(/"/g, "")}"`;
