// @ts-check
// Ranking math: order, top-N with a folded remainder, and bar length per row.

import { largestRemainder } from "./shares.js";

/**
 * Rank items by value. Rows are sorted descending unless `sort` is `false`,
 * and numbered from 1. With `top`, only the first `top` rows are kept; with
 * `other` as well, the remainder folds into one unranked trailing row. Bar
 * length (`pct`) is relative to the largest row, the folded one included.
 * Share is relative to the total of every item. Negative and non-finite
 * values count as zero, and such a marker as none. The largest marker counts
 * for the bar length too, so each has a place. The folded row has one when
 * all of its items do.
 *
 * @template {string | number} Id
 * @param {ReadonlyArray<import("./rank.d.ts").RankItem<Id>>} items
 * @param {{ top?: number; other?: boolean; otherLabel?: string; sort?: boolean }} [options]
 * @returns {import("./rank.d.ts").Ranks<Id>}
 */
export function getRanks(
  items,
  { top, other = false, otherLabel = "Other", sort = true } = {},
) {
  const n = items.length;
  /** @type {Array<{ item: import("./rank.d.ts").RankItem<Id>; value: number }>} */
  const entries = new Array(n);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const value = items[i].value;
    const clean = Number.isFinite(value) && value > 0 ? value : 0;
    entries[i] = { item: items[i], value: clean };
    total += clean;
  }
  if (sort) entries.sort((a, b) => b.value - a.value);

  const limit = top !== undefined && top >= 0 && top < n ? Math.floor(top) : n;
  let folded = 0;
  /** @type {number | null} */
  let foldedMarker = 0;
  for (let i = limit; i < n; i++) {
    const marker = readMarker(entries[i].item);
    folded += entries[i].value;
    foldedMarker =
      marker === null || foldedMarker === null ? null : foldedMarker + marker;
  }
  const hasOther = other && limit < n;

  let max = hasOther ? Math.max(folded, foldedMarker ?? 0) : 0;
  for (let i = 0; i < limit; i++) {
    max = Math.max(max, entries[i].value, readMarker(entries[i].item) ?? 0);
  }
  /** @param {number | null} marker */
  const place = (marker) => ({
    marker,
    markerPct: marker !== null && max > 0 ? (marker / max) * 100 : 0,
    markerShare: marker !== null && total > 0 ? marker / total : 0,
  });

  /** @type {import("./rank.d.ts").RankRow<Id>[]} */
  const rows = new Array(limit);
  for (let i = 0; i < limit; i++) {
    const { item, value } = entries[i];
    rows[i] = {
      item,
      items: null,
      value,
      rank: i + 1,
      share: total > 0 ? value / total : 0,
      rounded: 0,
      pct: max > 0 ? (value / max) * 100 : 0,
      ...place(readMarker(item)),
      index: i,
    };
  }
  if (hasOther) {
    rows.push({
      item: {
        id: /** @type {Id} */ ("other"),
        label: otherLabel,
        value: folded,
      },
      items: entries.slice(limit).map((entry) => entry.item),
      value: folded,
      rank: null,
      share: total > 0 ? folded / total : 0,
      rounded: 0,
      pct: max > 0 ? (folded / max) * 100 : 0,
      ...place(foldedMarker),
      index: limit,
    });
  }

  // Rows past `top` count too, so the rows that show round as if all did.
  const shares = rows.map((row) => row.share);
  if (!hasOther && total > 0) shares.push(folded / total);
  const rounded = largestRemainder(shares, 100);
  rows.forEach((row, i) => {
    row.rounded = rounded[i];
  });

  return { rows };
}

/** @param {{ marker?: number | null }} item */
function readMarker({ marker }) {
  return typeof marker === "number" && Number.isFinite(marker) && marker >= 0
    ? marker
    : null;
}
