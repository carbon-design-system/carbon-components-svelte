/**
 * Short number, percent, and duration labels for dense graphics. Every
 * formatter comes from the shared `Intl` cache: none is built per call.
 */

export type FormatOptions = {
  locale?: string;
  /** Maximum fraction digits. @default 1 */
  digits?: number;
};

export type DurationOptions = {
  locale?: string;
  /** How many of the most significant units to show. @default 2 */
  largest?: number;
  /** @default "narrow" */
  style?: "narrow" | "short" | "long";
};

/** A `format` prop: `Intl.NumberFormat` options or a custom function. */
export type NumberFormat =
  Intl.NumberFormatOptions | ((value: number) => string);

/** `Intl.NumberFormat` with a minus sign where most locales write a hyphen. */
export function numberWriter(
  locale: string | undefined,
  options?: Intl.NumberFormatOptions,
): (value: number) => string;

/** Compact notation: `10K`, `1.2M`. */
export function formatCompact(value: number, options?: FormatOptions): string;

/** Format a ratio as a percentage: `0.084` becomes `8.4%`. */
export function formatPercent(ratio: number, options?: FormatOptions): string;

/**
 * Write a share in whole percent, or `<1%` for a part above zero that rounds
 * to 0. `share` is 0 to 1, `rounded` 0 to 100.
 */
export function formatShare(
  share: number,
  rounded: number,
  locale?: string,
): string;

/**
 * Format a share so that rounding hides neither end: `<1%` for a part above
 * nothing, `>99%` for a part short of the whole.
 */
export function formatPartialShare(
  share: number,
  options?: FormatOptions,
): string;

/**
 * Humanize a millisecond duration using its `largest` most significant
 * units: `4d`, `2h 15m`. Under a minute, seconds keep their tenths: `2.5s`.
 * Units are localized through `Intl.NumberFormat`.
 */
export function formatDuration(ms: number, options?: DurationOptions): string;

/**
 * Normalize a `format` prop to a function: `Intl.NumberFormat` options, a
 * custom function, or nothing (compact notation).
 */
export function resolveFormat(
  format: NumberFormat | undefined,
  locale?: string,
): (value: number) => string;

/** The same decimals in every value, so a column lines up. */
export function sameDecimals(
  own: NumberFormat | undefined,
  decimals: number,
): NumberFormat | undefined;
