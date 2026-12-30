import type { VizColor, VizPalette } from "./tokens.js";

type Read<T> = (row: T, index: number) => unknown;

/** Keys in the order of the rows, without the empty one. */
export function listGroups<T>(
  rows: ReadonlyArray<T>,
  groupOf: Read<T>,
): string[];

/** A color for every key, by the key, by its label, or from the palette. */
export function colorGroups(
  keys: ReadonlyArray<string>,
  palette: VizPalette,
  pinned: Record<string, VizColor>,
  labelOf?: (key: string) => string,
): Map<string, string>;

/** The rows left when groups are hidden. In a tree, a row goes with any row above it. */
export function dropGroups<T>(
  rows: ReadonlyArray<T>,
  groupOf: Read<T>,
  hidden: ReadonlySet<string>,
  tree?: { id: Read<T>; parent: Read<T> },
): ReadonlyArray<T>;

/** What is hidden after a press on `key` in the legend. */
export function nextHidden(
  keys: ReadonlyArray<string>,
  hidden: ReadonlyArray<string | number>,
  key: string,
  isolate: boolean,
): string[];

/** The same, with an event for each group that changes. */
export function toggleHidden(
  keys: ReadonlyArray<string>,
  hidden: ReadonlyArray<string | number>,
  key: string,
  isolate: boolean,
): { hidden: string[]; changes: Array<{ series: string; hidden: boolean }> };

/** The branch of a row of a tree, or an empty string for the top. */
export function branchAccessor<T>(
  rows: ReadonlyArray<T>,
  idOf: Read<T>,
  parentOf: Read<T>,
  root: string | number | null | undefined,
): (row: T, index: number) => string;
