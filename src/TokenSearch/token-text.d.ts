import type { DataTableFilter } from "../DataTable/column-filters.js";
import type { Facet, FilterValue } from "../FilterPanel/filter-model.js";

/** An option of a facet, and what people write for it. */
export interface OptionWord {
  word: string;
  label: string;
  value: FilterValue;
  /** Its own value, or those of the options below it */
  values: ReadonlyArray<FilterValue>;
}

export interface FacetWords {
  facet: Facet;
  word: string;
  options: OptionWord[];
}

export interface TokenPiece {
  /** Without its quotes */
  text: string;
  start: number;
  end: number;
  quoted: boolean;
}

export interface Token {
  start: number;
  end: number;
  /** What is before the colon. Unset for a word without one */
  key: string | undefined;
  negated: boolean;
  /** The values between commas */
  pieces: TokenPiece[];
}

export interface TextPart {
  start: number;
  end: number;
  /** Whether it has the name of a filter */
  known: boolean;
}

export type TextProblemCode =
  | "unknownFilter"
  | "unknownValue"
  | "missingValue"
  | "notNumber"
  | "notDate"
  | "commaIsOr";

export interface TextProblem {
  code: TextProblemCode;
  /** Name of the filter */
  name: string;
  /** The value that isn't understood */
  value: string;
  start: number;
  end: number;
  /** The whole text with this part corrected */
  fix?: string | undefined;
  /** What the correction says */
  fixName?: string | undefined;
}

export interface ParsedText {
  filters: DataTableFilter[];
  /** The words that are no filter */
  query: string;
  parts: TextPart[];
  problems: TextProblem[];
}

/** In lower case and without accents. */
export function foldText(text: string): string;

/** A label as one word: "In progress" is `in-progress`. */
export function toWord(label: string): string;

/** What people write for each facet and each of its options. */
export function facetWords(facets: ReadonlyArray<Facet>): FacetWords[];

/** The words and filters of a text, with their places. */
export function tokenize(text: string): Token[];

/**
 * The day of a date such as `2026-12-18`, `@today` or `@today-7d`, or `null`
 * for another text.
 */
export function resolveDate(text: string, now?: Date): string | null;

/** The word that a mistyped one is most likely to be. */
export function nearestWord(
  typed: string,
  words: ReadonlyArray<string>,
): string | undefined;

export function findFacet(
  words: ReadonlyArray<FacetWords>,
  key: string,
): FacetWords | undefined;

/** The filters in a text, its other words, and what isn't understood. */
export function parseText(
  text: string,
  words: ReadonlyArray<FacetWords>,
  now?: Date,
): ParsedText;

/** Filters and words as text. It leaves out a filter without a facet. */
export function formatText(
  words: ReadonlyArray<FacetWords>,
  filters: ReadonlyArray<DataTableFilter>,
  query?: string,
): string;
