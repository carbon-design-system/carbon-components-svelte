// @ts-check
// Short number, percent, and duration labels for dense graphics. Every
// formatter comes from the shared `Intl` cache: none is built per call.
import { getNumberFormatter } from "../../utils/intl-formatter-cache.js";

/** @typedef {import("./format-compact.d.ts").FormatOptions} FormatOptions */
/** @typedef {import("./format-compact.d.ts").DurationOptions} DurationOptions */
/** @typedef {import("./format-compact.d.ts").NumberFormat} NumberFormat */

/**
 * Compact notation: `10K`, `1.2M`.
 *
 * @param {number} value
 * @param {FormatOptions} [options]
 * @returns {string}
 */
export function formatCompact(value, { locale, digits = 1 } = {}) {
  return getNumberFormatter(locale, {
    notation: "compact",
    compactDisplay: "short",
    maximumFractionDigits: digits,
  }).format(value);
}

/**
 * Format a ratio as a percentage: `0.084` becomes `8.4%`.
 *
 * @param {number} ratio
 * @param {FormatOptions} [options]
 * @returns {string}
 */
export function formatPercent(ratio, { locale, digits = 1 } = {}) {
  return getNumberFormatter(locale, {
    style: "percent",
    maximumFractionDigits: digits,
  }).format(ratio);
}

/**
 * Write a share in whole percent. A part above zero that rounds to 0 reads
 * `<1%`, so it isn't taken for nothing.
 *
 * @param {number} share The exact share, 0 to 1.
 * @param {number} rounded The share in whole percent.
 * @param {string} [locale]
 * @returns {string}
 */
export function formatShare(share, rounded, locale) {
  return share > 0 && rounded === 0
    ? `<${formatPercent(0.01, { locale, digits: 0 })}`
    : formatPercent(rounded / 100, { locale, digits: 0 });
}

/**
 * Format a share so that rounding hides neither end: a part above nothing
 * reads `<1%`, not `0%`, and a part short of the whole `>99%`, not `100%`.
 *
 * @param {number} share The exact share, 0 to 1.
 * @param {FormatOptions} [options]
 * @returns {string}
 */
export function formatPartialShare(share, options = {}) {
  const write = (/** @type {number} */ ratio) => formatPercent(ratio, options);
  const text = write(share);
  const least = 10 ** -(2 + (options.digits ?? 1));
  if (share > 0 && text === write(0)) return `<${write(least)}`;
  if (share < 1 && text === write(1)) return `>${write(1 - least)}`;
  return text;
}

const UNITS = /** @type {const} */ ([
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
  ["second", 1000],
  ["millisecond", 1],
]);

/**
 * Humanize a millisecond duration using its `largest` most significant
 * units: `4d`, `2h 15m`. Under a minute, seconds keep their tenths: `2.5s`.
 * Units are localized through `Intl.NumberFormat`.
 *
 * @param {number} ms
 * @param {DurationOptions} [options]
 * @returns {string}
 */
export function formatDuration(
  ms,
  { locale, largest = 2, style = "narrow" } = {},
) {
  if (!Number.isFinite(ms)) return "";
  const rounded = Math.round(ms);
  let rest = Math.abs(rounded);
  /** @type {string[]} */
  const parts = [];

  for (let i = 0; i < UNITS.length && parts.length < largest; i++) {
    const [unit, size] = UNITS[i];
    // Sub-second precision only matters when nothing larger was shown.
    if (unit === "millisecond" && parts.length > 0) break;
    const tenths = unit === "second" && parts.length === 0;
    const amount = tenths
      ? Math.floor(rest / 100) / 10
      : Math.floor(rest / size);
    if (tenths && amount < 1) continue;
    if (amount === 0 && parts.length === 0 && unit !== "millisecond") continue;
    if (amount === 0 && parts.length > 0) continue;
    rest -= amount * size;
    parts.push(
      getNumberFormatter(locale, {
        style: "unit",
        unit,
        unitDisplay: style,
        maximumFractionDigits: 1,
      }).format(amount),
    );
  }

  const text = parts.join(" ");
  return rounded < 0 ? `-${text}` : text;
}

/**
 * Normalize a `format` prop to a function: `Intl.NumberFormat` options, a
 * custom function, or nothing (compact notation).
 *
 * @param {NumberFormat | undefined} format
 * @param {string} [locale]
 * @returns {(value: number) => string}
 */
export function resolveFormat(format, locale) {
  if (typeof format === "function") return format;
  if (format) {
    const formatter = getNumberFormatter(locale, format);
    return (value) => formatter.format(value);
  }
  return (value) => formatCompact(value, { locale });
}

/**
 * `resolveFormat` with a minus sign as wide as the plus, where `Intl` writes
 * a hyphen. A function writes its own.
 *
 * @param {NumberFormat | undefined} format
 * @param {string} [locale]
 * @returns {(value: number) => string}
 */
export function resolveSigned(format, locale) {
  const write = resolveFormat(format, locale);
  if (typeof format === "function") return write;
  return (value) => write(value).replace("-", "\u2212");
}

/**
 * The same decimals in every value, so a column lines up. A function and the
 * compact notation keep their own.
 *
 * @param {import("./format-compact.d.ts").NumberFormat | undefined} own
 * @param {number} decimals
 * @returns {import("./format-compact.d.ts").NumberFormat | undefined}
 */
export function sameDecimals(own, decimals) {
  if (typeof own === "function" || own?.notation === "compact") return own;
  const digits =
    own?.maximumFractionDigits ??
    Math.max(0, own?.style === "percent" ? decimals - 2 : decimals);
  return {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    ...own,
  };
}
