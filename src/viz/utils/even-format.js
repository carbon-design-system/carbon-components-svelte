// @ts-check
import { resolveFormat, sameDecimals } from "./format-compact.js";
import { decimalsOf } from "./spread.js";

/**
 * Writes the values of one scale. Without a `format` they all have the same
 * decimals, so none looks more exact than another.
 *
 * @param {import("./format-compact.d.ts").NumberFormat | undefined} format
 * @param {ReadonlyArray<number | null>} values
 * @param {string} [locale]
 */
export function resolveEven(format, values, locale) {
  const decimals = format ? 0 : decimalsOf(values);
  return resolveFormat(
    decimals > 0 ? sameDecimals(undefined, decimals) : format,
    locale,
  );
}
