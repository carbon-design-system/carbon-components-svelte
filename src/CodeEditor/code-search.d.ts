import type { Writable } from "svelte/store";
import type { CodeEdit, CodePosition } from "./code-text.js";

/** A match within a line. All from 1, `endColumn` after its last letter. */
export interface CodeMatch {
  line: number;
  column: number;
  endColumn: number;
}

/** What a search bar needs of an editor. */
export interface CodeSearch {
  code: string;
  count: number;
  /** Of the current match, from 1, or 0. */
  position: number;
  canReplace: boolean;
  find(searchText: string, matchCase: boolean): void;
  next(): void;
  previous(): void;
  replace(text: string): void;
  /** Returns how many it replaced. */
  replaceAll(text: string): number;
  undo(): void;
  redo(): void;
  /** Focus the field with the current match selected. */
  select(): void;
  /** The selected text, or "" for none or more than one line. */
  selected(): string;
}

/** Every match, in order. Accents count, also when the case doesn't. */
export function findMatches(
  lines: ReadonlyArray<string>,
  searchText: string,
  matchCase: boolean,
): CodeMatch[];

/** The index of the first match from a place on, else of the first, or -1. */
export function matchFrom(
  matches: ReadonlyArray<CodeMatch>,
  place: CodePosition,
): number;

/** Where the matches are in each line after `from`, up to `to`. */
export function partsByLine(
  matches: ReadonlyArray<CodeMatch>,
  from: number,
  to: number,
): Map<number, Array<readonly [start: number, end: number]>>;

/** One edit for all of `matches`, of which there is at least one. */
export function replaceEdit(
  lines: ReadonlyArray<string>,
  matches: ReadonlyArray<CodeMatch>,
  insert: string,
  start: number,
  end: number,
): CodeEdit;

/** The search of the editor that `field` belongs to, `null` without one. */
export function codeSearchOf(
  field: HTMLTextAreaElement,
): Writable<CodeSearch | null>;
