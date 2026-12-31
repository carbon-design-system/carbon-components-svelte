// @ts-check
import { findAllText, toPlain } from "../utils/find-text.js";

/** The levels a log can show, most severe first. */
export const LOG_LEVELS = /** @type {const} */ ([
  "error",
  "warn",
  "info",
  "debug",
]);

const LINE_BREAK = /\r\n|\n|\r/;
const WARN = LOG_LEVELS.indexOf("warn");
const DEBUG = LOG_LEVELS.indexOf("debug");

/**
 * @template {{ text: string; level?: string }} Item
 * @typedef {import("./log-view.js").LogRow<Item>} LogRow
 */

/**
 * @template {{ text: string; level?: string }} Item
 * @typedef {object} LogEntry
 * @property {Item} item
 * @property {LogRow<Item>[]} rows
 * @property {number} rank - Its place in `LOG_LEVELS`, or -1.
 * @property {boolean} found - Whether one of its lines has the search text.
 */

/**
 * @param {string} text
 * @returns {string[]}
 */
function splitLines(text) {
  const lines = text.split(LINE_BREAK);
  // A line break at the end closes the last line.
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

/** @param {string | undefined} level */
const rankOf = (level) =>
  /** @type {ReadonlyArray<string | undefined>} */ (LOG_LEVELS).indexOf(level);

/**
 * @template {{ text: string; level?: string }} Item
 * @returns {import("./log-view.js").LogView<Item>}
 */
export function createLogView() {
  /** @type {Item[]} A copy, so an array changed in place is seen too. */
  let known = [];
  /** @type {LogEntry<Item>[]} */
  let entries = [];
  let nextKey = 0;
  let query = "";
  /** The least severe rank that shows. */
  let limit = DEBUG;
  let matchesOnly = false;
  /** @type {import("./log-view.js").LogViewState<Item>} */
  let state = {
    rows: [],
    matches: [],
    levelCounts: { error: 0, warn: 0, info: 0, debug: 0 },
    replaced: false,
  };

  /** @param {LogRow<Item>[]} rows */
  const hasQuery = (rows) =>
    query !== "" && rows.some((row) => toPlain(row.text).includes(query));

  /**
   * @param {Item} item
   * @returns {LogEntry<Item>}
   */
  function toEntry(item) {
    const rows = splitLines(String(item.text ?? "")).map(
      (text, index, lines) => ({
        key: nextKey++,
        item,
        text,
        first: index === 0,
        last: index === lines.length - 1,
      }),
    );
    return { item, rows, rank: rankOf(item.level), found: hasQuery(rows) };
  }

  /** @param {LogEntry<Item>} entry */
  function hasLevel({ rank }) {
    if (limit === DEBUG) return true;
    // A line that doesn't say its level isn't a debug line.
    return rank === -1 ? limit > WARN : rank <= limit;
  }

  /** @param {LogEntry<Item>} entry */
  const isMatch = (entry) => entry.found && hasLevel(entry);

  /** @param {LogEntry<Item>} entry */
  const isShown = (entry) =>
    hasLevel(entry) && (!matchesOnly || query === "" || entry.found);

  /** @param {LogEntry<Item>[]} list */
  const rowsOf = (list) =>
    list.flatMap((entry) => (isShown(entry) ? entry.rows : []));

  /** @param {LogEntry<Item>[]} list */
  const matchesOf = (list) => list.filter(isMatch).map((entry) => entry.item);

  /**
   * @param {LogEntry<Item>[]} added
   * @param {LogEntry<Item>[]} removed
   */
  function countLevels(added, removed) {
    const counts = { ...state.levelCounts };
    for (const { rank } of added) if (rank >= 0) counts[LOG_LEVELS[rank]]++;
    for (const { rank } of removed) if (rank >= 0) counts[LOG_LEVELS[rank]]--;
    return counts;
  }

  /** @param {ReadonlyArray<Item>} items */
  function countDropped(items) {
    if (items.length === 0) return -1;
    const dropped = known.indexOf(items[0]);
    return items.length >= known.length - dropped &&
      known.every((item, i) => i < dropped || items[i - dropped] === item)
      ? dropped
      : -1;
  }

  /**
   * The entry closest to the one at `index`: itself, else down, else up.
   * @param {number} index
   * @param {(entry: LogEntry<Item>) => boolean} test
   */
  function closest(index, test) {
    for (let i = index; i < entries.length; i++) {
      if (test(entries[i])) return entries[i];
    }
    for (let i = index - 1; i >= 0; i--) {
      if (test(entries[i])) return entries[i];
    }
    return null;
  }

  return {
    update(items, options = {}) {
      const nextQuery = options.searchText?.trim()
        ? toPlain(options.searchText)
        : "";
      const rank = rankOf(options.minLevel);
      const nextLimit = rank === -1 ? DEBUG : rank;
      const changed =
        nextQuery !== query ||
        nextLimit !== limit ||
        !!options.matchesOnly !== matchesOnly;
      // What doesn't have "err" doesn't have "error" either.
      const narrower = query !== "" && nextQuery.includes(query);
      const searched = nextQuery !== query;
      query = nextQuery;
      limit = nextLimit;
      matchesOnly = !!options.matchesOnly;

      const dropped = countDropped(items);
      const replaced = dropped === -1 && known.length + items.length > 0;
      const removed = replaced ? entries : entries.slice(0, dropped);
      const kept = replaced ? [] : entries.slice(removed.length);

      if (searched) {
        for (const entry of kept) {
          entry.found = (!narrower || entry.found) && hasQuery(entry.rows);
        }
      }
      const added = items.slice(kept.length).map(toEntry);
      if (!changed && added.length === 0 && removed.length === 0) {
        if (state.replaced) state = { ...state, replaced: false };
        return state;
      }

      const levelCounts =
        added.length > 0 || removed.length > 0
          ? countLevels(added, removed)
          : state.levelCounts;
      let { rows, matches } = state;
      if (changed || replaced) {
        entries = kept.concat(added);
        rows = rowsOf(entries);
        matches = matchesOf(entries);
      } else {
        const goneMatches = matchesOf(removed).length;
        const newMatches = matchesOf(added);
        entries = kept.concat(added);
        rows = rows.slice(rowsOf(removed).length).concat(rowsOf(added));
        if (goneMatches > 0 || newMatches.length > 0) {
          matches = matches.slice(goneMatches).concat(newMatches);
        }
      }
      known = items.slice();
      state = { rows, matches, levelCounts, replaced };
      return state;
    },
    closestMatch(item) {
      return closest(Math.max(0, known.indexOf(item)), isMatch)?.item ?? null;
    },
    closestShown(item) {
      return closest(Math.max(0, known.indexOf(item)), isShown)?.item ?? null;
    },
    has: (item) => known.includes(item),
    matchRow(item) {
      const entry = entries[known.indexOf(item)];
      return entry?.rows.find((row) => hasQuery([row])) ?? null;
    },
    countAfter(item) {
      let count = 0;
      for (let i = entries.length - 1; i >= 0; i--) {
        if (entries[i].item === item) break;
        if (isShown(entries[i])) count++;
      }
      return count;
    },
  };
}

/** A line of 20,000 letters would have as many marks. */
const MAX_MARKS = 200;

/**
 * @param {string} text
 * @param {string} searchText
 * @returns {Array<{ start: number; text: string; mark: boolean }>}
 */
export function splitMarks(text, searchText) {
  const ranges = searchText.trim()
    ? findAllText(text, searchText, MAX_MARKS)
    : [];
  /** @type {Array<{ start: number; text: string; mark: boolean }>} */
  const parts = [];
  let start = 0;
  for (const [from, to] of ranges) {
    parts.push({ start, text: text.slice(start, from), mark: false });
    parts.push({ start: from, text: text.slice(from, to), mark: true });
    start = to;
  }
  parts.push({ start, text: text.slice(start), mark: false });
  return parts.filter((part) => part.text !== "" || ranges.length === 0);
}
