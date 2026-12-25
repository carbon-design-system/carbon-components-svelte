// @ts-check
import { getNumberFormatter } from "../utils/intl-formatter-cache.js";

const MISSING = "–";

/**
 * The inline edge a column's values stand at.
 *
 * @param {{ kind?: string; columnAlign?: string } | undefined} header
 * @param {"ltr" | "rtl"} direction
 * @returns {"start" | "end"}
 */
export function columnEdge(header, direction) {
  if (header?.kind === "number") return direction === "rtl" ? "start" : "end";
  return header?.columnAlign === "end" ? "end" : "start";
}

/**
 * The text of a value in a `kind: "number"` column. Formatted text, such as
 * `"14,968"`, stays as it is.
 *
 * @param {unknown} value
 * @param {Intl.NumberFormatOptions} [format]
 * @param {string} [locale]
 * @returns {string}
 */
export function formatNumberValue(value, format, locale) {
  if (value === undefined || value === null) return MISSING;
  if (typeof value !== "number" && typeof value !== "bigint") {
    return String(value);
  }
  // By default es, it and pl write 14.968 but 6548, so thousands don't line up.
  const formatter = getNumberFormatter(locale, {
    useGrouping: /** @type {any} */ ("always"),
    ...format,
  });
  const text = formatter.format(value);
  if (!text.includes("-")) return text;
  // The minus sign is as wide as the plus; the hyphen is narrower.
  return formatter
    .formatToParts(value)
    .map((part) =>
      part.type === "minusSign" ? part.value.replace("-", "−") : part.value,
    )
    .join("");
}

/**
 * The text of a filter's or a total's value in a column, which has no row.
 *
 * @param {any} header
 * @param {unknown} value
 * @param {string} [locale]
 * @returns {any}
 */
export function displayColumnValue(header, value, locale) {
  if (header?.display) return header.display(value);
  if (header?.kind === "number") {
    return formatNumberValue(value, header.format, locale);
  }
  return value;
}
