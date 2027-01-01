// @ts-check
import { findAllText, toPlain } from "../utils/find-text.js";
import { readAnsi } from "./ansi.js";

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
 * @property {boolean} kept - Whether the page's filter lets it through.
 * @property {LogRepeats<Item> | null} repeats - The equal entries it is one of.
 * @property {boolean} open - Whether the reader opened those.
 */

/**
 * @template {{ text: string; level?: string }} Item
 * @typedef {object} LogRepeats
 * @property {LogEntry<Item>[]} entries - Oldest first, at least two.
 * @property {boolean} open
 */

/**
 * @param {string} text
 * @returns {Array<ReturnType<typeof readAnsi>>}
 */
function splitLines(text) {
  const { text: plain, runs } = readAnsi(text);
  const lines = plain.split(LINE_BREAK);
  // A line break at the end closes the last line.
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
  if (runs.length === 0) return lines.map((line) => ({ text: line, runs }));

  let from = 0;
  let next = 0;
  return lines.map((line) => {
    const to = from + line.length;
    while (next < runs.length && runs[next].end <= from) next++;
    const own = [];
    // A color can go on over several lines, also over empty ones.
    const end = line === "" ? 0 : runs.length;
    for (let i = next; i < end && runs[i].start < to; i++) {
      own.push({
        ...runs[i],
        start: Math.max(runs[i].start, from) - from,
        end: Math.min(runs[i].end, to) - from,
      });
    }
    from = to + (plain.startsWith("\r\n", to) ? 2 : 1);
    return { text: line, runs: own };
  });
}

/**
 * @template {{ text: string; level?: string; source?: string }} Item
 * @param {LogEntry<Item>} a
 * @param {LogEntry<Item>} b
 */
const isEqual = (a, b) =>
  a.item.level === b.item.level &&
  a.item.source === b.item.source &&
  a.rows.length === b.rows.length &&
  a.rows.every((row, i) => row.text === b.rows[i].text);

/** @param {string | undefined} level */
const rankOf = (level) =>
  /** @type {ReadonlyArray<string | undefined>} */ (LOG_LEVELS).indexOf(level);

/**
 * @template {{ text: string; level?: string; source?: string }} Item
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
  let collapse = false;
  /** Whether equal entries were opened or closed since the last update. */
  let toggled = false;
  /** @type {((item: Item) => boolean) | undefined} */
  let filter;
  /** @type {import("./log-view.js").LogViewState<Item>} */
  let state = {
    rows: [],
    matches: [],
    repeats: new Map(),
    levelCounts: { error: 0, warn: 0, info: 0, debug: 0 },
    replaced: false,
    refiltered: false,
  };

  /** @param {Item} item */
  const passes = (item) => !filter || !!filter(item);

  /** @param {LogRow<Item>[]} rows */
  const hasQuery = (rows) =>
    query !== "" && rows.some((row) => toPlain(row.text).includes(query));

  /**
   * @param {Item} item
   * @returns {LogEntry<Item>}
   */
  function toEntry(item) {
    const rows = splitLines(String(item.text ?? "")).map(
      ({ text, runs }, index, lines) => ({
        key: nextKey++,
        item,
        text,
        runs,
        first: index === 0,
        last: index === lines.length - 1,
      }),
    );
    return {
      item,
      rows,
      rank: rankOf(item.level),
      found: hasQuery(rows),
      kept: passes(item),
      repeats: null,
      open: false,
    };
  }

  /** @param {LogEntry<Item>} entry */
  function hasLevel({ rank }) {
    if (limit === DEBUG) return true;
    // A line that doesn't say its level isn't a debug line.
    return rank === -1 ? limit > WARN : rank <= limit;
  }

  /** @param {LogEntry<Item>} entry */
  const isMatch = (entry) => entry.found && entry.kept && hasLevel(entry);

  /** @param {LogEntry<Item>} entry */
  const isShown = (entry) =>
    entry.kept &&
    hasLevel(entry) &&
    (!matchesOnly || query === "" || entry.found);

  /**
   * The entry that stands for this one: itself, or the first of its equals
   * while those are one row.
   * @param {LogEntry<Item>} entry
   */
  const leadOf = (entry) =>
    entry.repeats && !entry.repeats.open ? entry.repeats.entries[0] : entry;

  /** @param {LogEntry<Item>} entry */
  const isVisible = (entry) => isShown(entry) && leadOf(entry) === entry;

  /** Find the entries that show after an equal one. */
  function findRepeats() {
    /** @type {LogEntry<Item> | null} */
    let previous = null;
    for (const entry of entries) {
      entry.repeats = null;
      if (!collapse || !isShown(entry)) continue;
      if (previous && isEqual(previous, entry)) {
        previous.repeats ??= { entries: [previous], open: previous.open };
        entry.repeats = previous.repeats;
        entry.repeats.entries.push(entry);
        entry.repeats.open ||= entry.open;
      }
      previous = entry;
    }
    /** @type {import("./log-view.js").LogViewState<Item>["repeats"]} */
    const repeats = new Map();
    for (const { repeats: own } of entries) {
      if (!own || repeats.has(own.entries[0].item)) continue;
      // New ones are open too, so they stay so when the first ones go.
      for (const entry of own.entries) entry.open = own.open;
      repeats.set(own.entries[0].item, {
        count: own.entries.length,
        last: own.entries[own.entries.length - 1].item,
        open: own.open,
      });
    }
    return repeats;
  }

  /** @param {LogEntry<Item>[]} list */
  const rowsOf = (list) =>
    list.flatMap((entry) => (isVisible(entry) ? entry.rows : []));

  /** @param {LogEntry<Item>[]} list */
  const matchesOf = (list) =>
    list
      .filter((entry) => isMatch(entry) && leadOf(entry) === entry)
      .map((entry) => entry.item);

  /**
   * @param {import("./log-view.js").LogViewState<Item>["levelCounts"]} from
   * @param {LogEntry<Item>[]} list
   * @param {1 | -1} by
   */
  function countLevels(from, list, by) {
    const counts = { ...from };
    for (const { rank, kept } of list) {
      if (kept && rank >= 0) counts[LOG_LEVELS[rank]] += by;
    }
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
   * The entry closest to the one at `index`: itself, else down, else up, or
   * the one that stands for it.
   * @param {number} index
   * @param {(entry: LogEntry<Item>) => boolean} test
   */
  function closest(index, test) {
    for (let i = index; i < entries.length; i++) {
      if (test(entries[i])) return leadOf(entries[i]);
    }
    for (let i = index - 1; i >= 0; i--) {
      if (test(entries[i])) return leadOf(entries[i]);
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
      const nextFilter = options.filter;
      const otherFilter = nextFilter !== filter;
      // What doesn't have "err" doesn't have "error" either.
      const narrower = query !== "" && nextQuery.includes(query);
      const searched = nextQuery !== query;
      let changed =
        searched ||
        nextLimit !== limit ||
        !!options.matchesOnly !== matchesOnly ||
        !!options.collapse !== collapse ||
        toggled;
      query = nextQuery;
      limit = nextLimit;
      matchesOnly = !!options.matchesOnly;
      collapse = !!options.collapse;
      toggled = false;
      filter = nextFilter;

      const dropped = countDropped(items);
      const replaced = dropped === -1 && known.length + items.length > 0;
      const removed = replaced ? entries : entries.slice(0, dropped);
      const stayed = replaced ? [] : entries.slice(removed.length);

      // A function written in the markup can be another one each time.
      let refiltered = false;
      if (otherFilter) {
        for (const entry of stayed) {
          const kept = passes(entry.item);
          if (kept !== entry.kept) refiltered = true;
          entry.kept = kept;
        }
      }
      changed ||= refiltered;

      if (searched) {
        for (const entry of stayed) {
          entry.found = (!narrower || entry.found) && hasQuery(entry.rows);
        }
      }
      const added = items.slice(stayed.length).map(toEntry);
      if (!changed && added.length === 0 && removed.length === 0) {
        if (state.replaced || state.refiltered) {
          state = { ...state, replaced: false, refiltered: false };
        }
        return state;
      }

      let { rows, matches, repeats, levelCounts } = state;
      if (refiltered || replaced) {
        const none = { error: 0, warn: 0, info: 0, debug: 0 };
        levelCounts = countLevels(none, stayed.concat(added), 1);
      } else if (added.length > 0 || removed.length > 0) {
        levelCounts = countLevels(levelCounts, added, 1);
        levelCounts = countLevels(levelCounts, removed, -1);
      }
      // One more line can be one more of the last one's equals.
      if (changed || replaced || collapse) {
        entries = stayed.concat(added);
        repeats = findRepeats();
        rows = rowsOf(entries);
        matches = matchesOf(entries);
      } else {
        const goneMatches = matchesOf(removed).length;
        const newMatches = matchesOf(added);
        entries = stayed.concat(added);
        rows = rows.slice(rowsOf(removed).length).concat(rowsOf(added));
        if (goneMatches > 0 || newMatches.length > 0) {
          matches = matches.slice(goneMatches).concat(newMatches);
        }
      }
      known = items.slice();
      state = { rows, matches, repeats, levelCounts, replaced, refiltered };
      return state;
    },
    closestMatch(item) {
      return closest(Math.max(0, known.indexOf(item)), isMatch)?.item ?? null;
    },
    closestShown(item) {
      return closest(Math.max(0, known.indexOf(item)), isShown)?.item ?? null;
    },
    lead(item) {
      const entry = entries[known.indexOf(item)];
      return entry ? leadOf(entry).item : null;
    },
    toggle(item) {
      const own = entries[known.indexOf(item)]?.repeats;
      if (!own) return;
      for (const entry of own.entries) entry.open = !own.open;
      toggled = true;
    },
    reveal(start, end = start) {
      const list = new Set(entries.slice(start, end + 1).filter(isShown));
      for (const entry of list) {
        if (leadOf(entry) === entry || !entry.repeats) continue;
        const equals = entry.repeats.entries;
        // All of them are in the closed row too.
        if (list.has(equals[0]) && list.has(equals[equals.length - 1])) {
          continue;
        }
        entry.repeats.open = true;
        for (const equal of equals) equal.open = true;
        toggled = true;
      }
      return toggled;
    },
    has: (item) => known.includes(item),
    matchRow(item) {
      const entry = entries[known.indexOf(item)];
      return entry?.rows.find((row) => hasQuery([row])) ?? null;
    },
    shown: (start = 0, end = entries.length - 1) =>
      entries
        .slice(start, end + 1)
        .filter(isShown)
        .map((entry) => entry.item),
    stepShown(item, by, test) {
      const step = by < 0 ? -1 : 1;
      let left = Math.abs(by);
      let found = item;
      let i = known.indexOf(item) + step;
      for (; left > 0 && i >= 0 && i < entries.length; i += step) {
        if (!isVisible(entries[i]) || !test(entries[i].item)) continue;
        found = entries[i].item;
        left--;
      }
      return found;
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
