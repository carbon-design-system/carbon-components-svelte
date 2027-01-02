import type { HeatPalette } from "./heat-grid.js";

/** A region of a map with the rows that belong to it. */
export type PlaceItem<T = any> = {
  id: string;
  label: string;
  /** The sum of its rows, or `null` without a value. */
  value: number | null;
  rows: T[];
};

/** The same with its color, for a value. */
export type Place<T = any> = PlaceItem<T> & {
  color?: string;
  /** A color that can be read on it. */
  textColor?: string;
  /** Whether the color hardly stands out from the page. */
  isPale: boolean;
};

/** What a screen reader hears about a map. */
export type PlaceWords = {
  size: (count: number, known: number, locale?: string) => string;
  /** After `size`, on a map with points. */
  points: (count: number, locale?: string) => string;
  highest: (name: string, value: string) => string;
  lowest: (name: string, value: string) => string;
  selected: string;
};

export const PLACE_WORDS: PlaceWords;

/**
 * Sums the rows of each region, and colors it. A row of another region is
 * left out.
 */
export function colorPlaces<T>(
  regions: ReadonlyArray<{ id: string; label: string }>,
  rows: ReadonlyArray<T>,
  options: {
    region: (row: T, index: number) => unknown;
    value: (row: T, index: number) => unknown;
    palette: HeatPalette;
    /** The ends of the ramp. Defaults to the lowest and the highest sum. */
    domain?: readonly [number, number];
  },
): { places: Place<T>[]; range: readonly [number, number] };

/** How many regions there are, and that with the highest and the lowest. */
export function describePlaces(
  places: ReadonlyArray<PlaceItem>,
  write: (value: number | null) => string,
  words: PlaceWords,
  locale?: string,
): { size: string; summary: string };
