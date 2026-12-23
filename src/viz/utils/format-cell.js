// @ts-check
import { formatDelta } from "../../utils/format-delta.js";
import { resolveFormat } from "./format-compact.js";

/** @typedef {import("./format-compact.d.ts").NumberFormat} NumberFormat */

const MISSING = "–";

/**
 * @param {number | null | undefined} value
 * @param {NumberFormat | undefined} format
 * @param {string | undefined} locale
 * @returns {string}
 */
export function formatCellNumber(value, format, locale) {
  if (typeof value !== "number" || !Number.isFinite(value)) return MISSING;
  const write = resolveFormat(format ?? {}, locale);
  const text = write(value);
  if (value <= 0) return text;

  const zero = write(0);
  if (text !== zero) return text;
  // The smallest power of ten the format can write: 1% for whole percents.
  for (let exponent = -8; exponent <= 8; exponent++) {
    const least = write(10 ** exponent);
    if (least !== zero) return `<${least}`;
  }
  return text;
}

/**
 * @param {number | null | undefined} value
 * @param {NumberFormat | undefined} format
 * @param {string | undefined} locale
 * @returns {string}
 */
export function formatCellChange(value, format, locale) {
  if (typeof value !== "number" || !Number.isFinite(value)) return MISSING;
  const options =
    typeof format === "function"
      ? { format }
      : { locale, formatOptions: format };
  return formatDelta(value, options) ?? MISSING;
}
