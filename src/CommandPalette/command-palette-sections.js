// @ts-check
import { matchWords } from "../utils/match-words.js";

/** @typedef {import("./CommandPalette.svelte.js").CommandPaletteItem} Item */
/** @typedef {import("./CommandPalette.svelte.js").CommandPaletteGroup} Group */
/** @typedef {import("./command-palette-sections.js").PaletteRow} Row */
/** @typedef {import("./command-palette-sections.js").PaletteSection} Section */

const DEFAULT_LIMIT = 5;
const RECENT = "recent";

export const STEP_SOURCE = "step";

/** @type {typeof import("./command-palette-sections.js").sourceKey} */
export function sourceKey({ id }) {
  return `group-${id}`;
}

/**
 * @param {ReadonlyArray<Item>} items
 * @param {string} text
 */
function search(items, text) {
  return matchWords(items, text, {
    itemToString: (item) => item.text,
    moreText: (item) => item.keywords,
  });
}

/** @type {typeof import("./command-palette-sections.js").readQuery} */
export function readQuery(query, groups) {
  const typed = query.trim();
  const only = groups.find(({ prefix }) => prefix && typed.startsWith(prefix));
  return {
    only,
    text: only?.prefix ? typed.slice(only.prefix.length).trim() : typed,
  };
}

/**
 * @param {string} key
 * @param {Group | null} group
 * @param {string} label
 * @param {{ items: ReadonlyArray<Item>, indices?: (item: Item) => number[] }} found
 * @param {{ limit?: number, total?: number }} [size]
 * @returns {Section}
 */
function toSection(
  key,
  group,
  label,
  { items, indices },
  { limit = Number.POSITIVE_INFINITY, total = items.length } = {},
) {
  /** @type {Row[]} */
  const rows = items.slice(0, limit).map((item) => ({
    type: "item",
    key: `${key}:${item.id}`,
    group,
    item,
    indices: indices?.(item) ?? [],
  }));
  if (group && total > rows.length) {
    rows.push({ type: "all", key: `${key}|all`, group, count: total });
  }
  return { key, label, rows, waiting: false };
}

/**
 * @param {string} key
 * @param {Group | null} group
 * @param {string} label
 * @param {import("./command-palette-sections.js").PaletteLoads} loads
 * @param {string} text
 * @param {number} limit
 * @returns {Section}
 */
function loadedSection(key, group, label, loads, text, limit) {
  const state = loads[key];
  if (state?.status === "error") {
    return {
      key,
      label,
      rows: [{ type: "error", key: `${key}|error`, group, source: key }],
      waiting: false,
    };
  }
  if (!state?.data) return { key, label, rows: [], waiting: true };
  const { items, total } =
    "items" in state.data ? state.data : { items: state.data };
  // The server chose them; only the letters to mark are found here.
  const { indices } = search(items, text);
  return toSection(key, group, label, { items, indices }, { limit, total });
}

/** @type {typeof import("./command-palette-sections.js").buildSections} */
export function buildSections({
  query,
  groups,
  recent,
  recentText,
  step,
  loads,
}) {
  if (step) {
    const text = query.trim();
    const all = Number.POSITIVE_INFINITY;
    if (step.load) {
      const section = loadedSection(STEP_SOURCE, null, "", loads, text, all);
      return { sections: [section], similar: false };
    }
    const found = search(step.items ?? [], text);
    return {
      sections: [toSection(STEP_SOURCE, null, "", found)],
      similar: Boolean(found.similar),
    };
  }

  const { only, text } = readQuery(query, groups);
  /** @type {Section[]} */
  const sections = [];
  /** @type {Section[]} */
  const similar = [];
  const suggested = new Set();

  if (!only && text === "" && recent.length > 0) {
    for (const item of recent) suggested.add(item.id);
    sections.push(toSection(RECENT, null, recentText, { items: recent }));
  }

  for (const group of only ? [only] : groups) {
    const { label, items = [], load } = group;
    const key = sourceKey(group);
    const limit = only
      ? Number.POSITIVE_INFINITY
      : (group.limit ?? DEFAULT_LIMIT);

    if (load) {
      if (text === "") continue;
      const section = loadedSection(key, group, label, loads, text, limit);
      sections.push(section);
      // The groups below would move once these rows arrive.
      if (section.waiting) break;
      continue;
    }

    const found = search(
      suggested.size > 0 ? items.filter((i) => !suggested.has(i.id)) : items,
      text,
    );
    // The recent items are above, and still count.
    const total =
      text === "" && found.items.length > limit ? items.length : undefined;
    (found.similar ? similar : sections).push(
      toSection(key, group, label, found, { limit, total }),
    );
  }

  const filled = sections.filter(
    ({ rows, waiting }) => waiting || rows.length > 0,
  );
  if (filled.length > 0 || similar.length === 0) {
    return { sections: filled, similar: false };
  }
  return { sections: similar, similar: true };
}
