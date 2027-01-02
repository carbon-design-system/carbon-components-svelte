import type { ReplacedWords } from "../utils/describe.js";

export type ParetoOptions<T> = {
  x: (row: T, index: number) => unknown;
  y: (row: T, index: number) => number | null | undefined;
  /** The share of the total that `few` makes up, from 0 to 1. */
  threshold: number;
};

export type ParetoCause<T> = {
  category: string;
  /** The sum of the category's rows. */
  value: number;
  /** The share of the total up to and including this one, from 0 to 1. */
  share: number;
  /** The first row of the category. */
  datum: T;
};

export type Pareto<T> = {
  /** Largest first. */
  causes: ParetoCause<T>[];
  /** The names of the first ones, up to the threshold. */
  few: string[];
};

/** The categories largest first, with the running share of the total. */
export function buildPareto<T>(
  rows: ReadonlyArray<T>,
  options: ParetoOptions<T>,
): Pareto<T>;

export type ParetoWords = {
  size: (groups: number, locale?: string) => string;
  largest: (name: string, value: string) => string;
  /** The groups up to the threshold. `share` is between 0 and 1. */
  few: (count: number, share: number, locale?: string) => string;
};

/** The words, so an app can translate them. */
export const PARETO_WORDS: ParetoWords;

/** The sentences of a chart, for its `summary`. */
export function paretoWords<T>(
  pareto: Pareto<T>,
  options: {
    write: (value: number) => string;
    words: ParetoWords;
    locale?: string;
  },
): ReplacedWords;
