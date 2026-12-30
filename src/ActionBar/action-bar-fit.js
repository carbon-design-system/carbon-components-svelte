// @ts-check

/**
 * @typedef {Object} FitEntry
 * @property {string} id
 * @property {"item" | "text" | "divider"} kind
 * @property {number} width - Size along the main axis, in pixels. Cached from
 *   the last time the entry was shown.
 * @property {number} priority - Higher stays visible longer.
 * @property {boolean} pinned - Never collapses.
 * @property {number} [least] - How narrow it gets in a tight bar.
 * @property {number} [lastResort] - Goes from a tight bar, the lowest first.
 */

/**
 * The size the shown entries take. A divider counts only between two shown
 * items, and only the first of several in a row.
 *
 * @param {ReadonlyArray<FitEntry>} entries - In DOM order.
 * @param {ReadonlySet<string>} removed
 * @returns {{ width: number; dividers: Set<string> }} `dividers` are the
 *   dividers that stay hidden.
 */
function measureShown(entries, removed) {
  let width = 0;
  let seenItem = false;
  /** @type {FitEntry | null} */
  let pending = null;
  /** @type {Set<string>} */
  const hiddenDividers = new Set();
  for (const entry of entries) {
    if (entry.kind === "divider") {
      if (seenItem && !pending) pending = entry;
      else hiddenDividers.add(entry.id);
    } else if (!removed.has(entry.id)) {
      if (pending) width += pending.width;
      pending = null;
      width += entry.width;
      seenItem = true;
    }
  }
  if (pending) hiddenDividers.add(pending.id);
  return { width, dividers: hiddenDividers };
}

/**
 * Pick the entries that collapse into the "More" menu. Entries go lowest
 * `priority` first, and among equals the last in DOM order first, until the
 * rest, and the trigger, fit in `available`. Pinned entries never go, and
 * a divider hides when it no longer sits between two shown items.
 *
 * With every other button gone and still no room, the bar is tight. The texts
 * shrink to their `least` and go, then the fields shrink to theirs, and then
 * the pinned buttons go.
 *
 * Pure arithmetic over sizes measured earlier: it reads no layout, so a
 * resize that calls it every frame cannot force one.
 *
 * @param {object} options
 * @param {ReadonlyArray<FitEntry>} options.entries - In DOM order.
 * @param {number} options.available - Room along the main axis.
 * @param {number} options.moreWidth - Size of the "More" trigger.
 * @returns {{ hidden: Set<string>; tight: boolean }} `hidden` are the ids that do not show.
 */
export function fitActionBar({ entries, available, moreWidth }) {
  const order = entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => entry.kind === "item" && !entry.pinned)
    .sort((a, b) => a.entry.priority - b.entry.priority || b.index - a.index)
    .map(({ entry }) => entry.id);

  /** @param {number} count */
  function shownWithout(count) {
    return measureShown(entries, new Set(order.slice(0, count)));
  }

  let count = 0;
  if (order.length > 0 && shownWithout(0).width > available) {
    // The width never grows as more entries are removed, so the first count
    // that fits can be searched for.
    let low = 1;
    let high = order.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (shownWithout(middle).width + moreWidth <= available) high = middle;
      else low = middle + 1;
    }
    count = low;
  }

  const hidden = new Set(order.slice(0, count));
  let room = available - (count > 0 ? moreWidth : 0);
  const tight =
    count === order.length && measureShown(entries, hidden).width > room;
  if (tight) {
    /** @param {boolean} all - Or only what goes when that isn't enough. */
    const shrunk = (all) =>
      entries.map((entry) =>
        all || entry.lastResort !== undefined
          ? { ...entry, width: entry.least ?? entry.width }
          : entry,
      );
    const texts = shrunk(false);
    const everything = shrunk(true);
    const candidates = entries
      .filter((entry) => entry.lastResort !== undefined)
      .reverse()
      .sort((a, b) => (a.lastResort ?? 0) - (b.lastResort ?? 0));
    for (const { id, kind } of candidates) {
      const parts = kind === "text" ? texts : everything;
      if (measureShown(parts, hidden).width <= room) continue;
      hidden.add(id);
      if (kind === "item") room = available - moreWidth;
    }
  }
  for (const id of measureShown(entries, hidden).dividers) hidden.add(id);
  return { hidden, tight };
}

/**
 * Whether two sets hold the same ids.
 * @param {ReadonlySet<string>} a
 * @param {ReadonlySet<string>} b
 * @returns {boolean}
 */
export function sameIds(a, b) {
  if (a.size !== b.size) return false;
  for (const id of a) if (!b.has(id)) return false;
  return true;
}
