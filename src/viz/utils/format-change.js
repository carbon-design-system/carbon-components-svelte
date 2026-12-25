// @ts-check
import { formatDelta } from "../../utils/format-delta.js";

const LEADING_HYPHEN = /^([^\p{L}\p{Nd}]*)-/u;

/**
 * `formatDelta` with a minus sign (U+2212) on a loss. `Intl` writes a hyphen
 * in most locales, which is shorter than the "+" of a gain.
 * @param {number | null | undefined} value
 * @param {import("../../utils/format-delta.js").FormatDeltaOptions} [options]
 * @returns {string | undefined}
 */
export function formatChange(value, options) {
  const text = formatDelta(value, options);
  return typeof value === "number" && value < 0
    ? text?.replace(LEADING_HYPHEN, "$1\u2212")
    : text;
}
