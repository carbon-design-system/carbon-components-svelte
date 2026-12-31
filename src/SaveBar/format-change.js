// @ts-check
import { getNumberFormatter } from "../utils/intl-formatter-cache.js";

/**
 * A value of a form as text, or `null` when it has no text of its own, such as
 * an object.
 *
 * @param {unknown} value
 * @param {{ locale?: string; onText: string; offText: string; emptyText: string }} texts
 * @returns {string | null}
 */
export function formatChangeValue(
  value,
  { locale, onText, offText, emptyText },
) {
  if (typeof value === "boolean") return value ? onText : offText;
  if (value == null || value === "" || Number.isNaN(value)) return emptyText;
  if (typeof value === "string") return value;
  if (typeof value === "number") return writeNumber(value, locale);
  if (!Array.isArray(value)) return null;
  if (value.length === 0) return emptyText;
  if (!value.every((item) => ["string", "number"].includes(typeof item)))
    return null;
  return new Intl.ListFormat(locale, { type: "conjunction" }).format(
    value.map((item) =>
      typeof item === "number" ? writeNumber(item, locale) : item,
    ),
  );
}

/**
 * @param {number} value
 * @param {string} [locale]
 */
function writeNumber(value, locale) {
  return getNumberFormatter(locale).format(value);
}
