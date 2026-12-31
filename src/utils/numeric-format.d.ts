/**
 * Number input string parsing and clamping.
 */

/** Replace the digits of other scripts, such as Arabic, with `0` to `9`. */
export function normalizeDigits(raw: string): string;

/** Parse a raw string; `null` for `""`, `"-"`, or NaN. */
export function parse(raw: string, useLocaleNormalize?: boolean): number | null;

/**
 * The symbols and words a formatter puts around its numbers, longest first.
 */
export function getAffixes(formatter: Intl.NumberFormat): string[];

/**
 * Parse with explicit group and decimal separators; `null` for empty or NaN.
 * For the `currency`, `percent` and `unit` styles, removes the given
 * `affixes`, rejects any other text, and reads a percent as a ratio.
 */
export function parseLocaleValue(
  raw: string,
  groupSeparator: string,
  decimalSeparator: string,
  style?: Intl.NumberFormatOptions["style"],
  affixes?: string[],
): number | null;

/** Remove the `prefix` and `suffix` of a field from text with a number. */
export function removeOwnText(raw: string, own: string[]): string;

/**
 * Whether each group separator stands where the locale puts one ("1,234", not
 * "0,75" in en-US). `sample` is a formatted number with two groups and a
 * fraction.
 */
export function isGroupedForLocale(
  raw: string,
  sample: Intl.NumberFormatPart[],
  affixes?: string[],
): boolean;

/** First step when empty: `stepStartValue`, else `min`, else 0. */
export function getDefaultValue(
  stepStartValue: number | undefined,
  min: number | undefined,
): number;

/** Clamp to `[min, max]`; undefined bounds are ignored. */
export function clamp(
  value: number,
  min: number | undefined,
  max: number | undefined,
): number;

/**
 * Round to the decimal places in `step`, or in one of `bounds`, the numbers
 * steps can start or stop at, if it has more.
 */
export function roundToStep(
  value: number,
  step: number,
  ...bounds: (number | undefined)[]
): number;
