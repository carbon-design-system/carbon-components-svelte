import type { FacetCounts } from "../FilterPanel/filter-model.js";
import type { FacetWords } from "./token-text.js";

export interface Suggestion {
  id: string;
  label: string;
  /** What goes in the text */
  word: string;
  /** Start and end of the typed letters in the label */
  hit: number[] | null;
  /** Number of results with it */
  count?: number | undefined;
}

export interface Suggestions {
  /** Name of the filter, blank for the list of filters */
  name: string;
  /** What is typed of it */
  prefix: string;
  /** What a suggestion takes the place of */
  start: number;
  end: number;
  /** Whether the rows are names of filters */
  isName: boolean;
  rows: Suggestion[];
}

/** What can go where the caret is, or `null` where nothing helps. */
export function suggestAt(
  text: string,
  caret: number,
  words: ReadonlyArray<FacetWords>,
  options: {
    counts?: FacetCounts | undefined;
    limit: number;
    dateText: (
      id: "today" | "yesterday" | "last7Days" | "last30Days",
    ) => string;
  },
): Suggestions | null;

/** The text to put in for a suggestion, and where the caret goes. */
export function insertSuggestion(
  text: string,
  suggestions: Suggestions,
  row: Suggestion,
): { insert: string; caret: number };
