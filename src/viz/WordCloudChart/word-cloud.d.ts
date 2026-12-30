type Read<T> = (row: T, index: number) => unknown;

export type ReadWords<T> = { word: Read<T>; value: Read<T>; group?: Read<T> };

export type CloudWord<T = unknown> = {
  text: string;
  /** The sum of its rows. */
  value: number;
  /** Empty without groups. */
  group: string;
  rows: T[];
};

/**
 * Add up the rows of each word, the largest first. A word has the group of its
 * first row.
 */
export function sumWords<T>(
  rows: ReadonlyArray<T>,
  read: ReadWords<T>,
): CloudWord<T>[];

export type CloudOptions = {
  width: number;
  height: number;
  /** The font size of the smallest word, in pixels. */
  minSize: number;
  /** The font size of the largest word, if all words fit. */
  maxSize: number;
  /** How wide a text is for each pixel of its font size. */
  widthOf: (text: string) => number;
};

export type PlacedWord = {
  /** Its place in the list of words. */
  index: number;
  /** The font size, in pixels. */
  size: number;
  /** The middle of the word. */
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
};

/**
 * Give each word a place, the largest in the middle and the others around it.
 * When one has no room, all are drawn smaller. At half of the size, the
 * smallest are left out instead.
 */
export function layoutWords(
  words: ReadonlyArray<{ text: string; value: number }>,
  options: CloudOptions,
): PlacedWord[];

/** The word under the pointer, or the nearest one if it is close, or -1. */
export function wordAt(
  words: ReadonlyArray<PlacedWord>,
  x: number,
  y: number,
): number;
