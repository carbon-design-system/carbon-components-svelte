// @ts-check
// Values by region, for the maps.
import { heatColor, isPale, rampDomain } from "./heat-grid.js";

/** The words, so an app can translate them. */
export const PLACE_WORDS = {
  /** @param {number} count @param {number} known @param {string} [locale] */
  size: (count, known, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "region" : "regions"}, ${known.toLocaleString(locale)} with a value.`,
  /** @param {number} count @param {string} [locale] */
  points: (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "point" : "points"}.`,
  /** @param {string} name @param {string} value */
  highest: (name, value) => `Highest: ${name}, ${value}.`,
  /** @param {string} name @param {string} value */
  lowest: (name, value) => `Lowest: ${name}, ${value}.`,
  selected: "selected",
};

/**
 * Sums the rows of each region, and colors it.
 *
 * @template T
 * @param {ReadonlyArray<{ id: string; label: string }>} regions
 * @param {ReadonlyArray<T>} rows
 * @param {{ region: (row: T, index: number) => unknown; value: (row: T, index: number) => unknown; palette: import("./heat-grid.d.ts").HeatPalette; domain?: readonly [number, number] }} options
 * @returns {{ places: import("./places.d.ts").Place<T>[]; range: readonly [number, number] }}
 */
export function colorPlaces(regions, rows, options) {
  const { region, value, palette, domain } = options;
  /** @type {Map<string, { value: number | null; rows: T[] }>} */
  const sums = new Map(
    regions.map(({ id }) => [id, { value: null, rows: [] }]),
  );
  for (const [index, row] of rows.entries()) {
    const amount = value(row, index);
    const sum = sums.get(String(region(row, index)));
    // `Number(null)` is 0, which would be drawn as the lowest value.
    if (!sum || amount === null || amount === undefined) continue;
    if (!Number.isFinite(Number(amount))) continue;
    sum.value = (sum.value ?? 0) + Number(amount);
    sum.rows.push(row);
  }

  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const sum of sums.values()) {
    if (sum.value === null) continue;
    low = Math.min(low, sum.value);
    high = Math.max(high, sum.value);
  }
  const range =
    domain ?? (low <= high ? rampDomain([low, high], palette) : [0, 0]);

  const places = regions.map(({ id, label }) => {
    const sum = sums.get(id) ?? { value: null, rows: [] };
    return {
      id,
      label,
      ...sum,
      ...(sum.value !== null && heatColor(sum.value, range, palette)),
      isPale: sum.value !== null && isPale(sum.value, range, palette),
    };
  });
  return { places, range };
}

/**
 * How many regions there are, and that with the highest and the lowest.
 *
 * @param {ReadonlyArray<import("./places.d.ts").PlaceItem>} places
 * @param {(value: number | null) => string} write
 * @param {import("./places.d.ts").PlaceWords} words
 * @param {string} [locale]
 */
export function describePlaces(places, write, words, locale) {
  const known = places
    .filter((place) => place.value !== null)
    .sort((a, b) => Number(b.value) - Number(a.value));
  const size = words.size(places.length, known.length, locale);
  const lowest = known[known.length - 1];
  return {
    size,
    summary: [
      size,
      ...(known.length > 0
        ? [words.highest(known[0].label, write(known[0].value))]
        : []),
      ...(known.length > 1
        ? [words.lowest(lowest.label, write(lowest.value))]
        : []),
    ].join(" "),
  };
}
