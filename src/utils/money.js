// @ts-check

const RE_BIDI = /[\u061c\u200e\u200f]/g;

/** @type {WeakMap<Intl.NumberFormat, import("./money.d.ts").Money>} */
const cache = new WeakMap();

/**
 * @param {Intl.NumberFormatPart[]} parts
 * @param {Intl.NumberFormatPartTypes} type
 */
const valueOf = (parts, type) =>
  parts.find((part) => part.type === type)?.value ?? "";

/**
 * @param {Intl.NumberFormat} formatter - Of the style "currency".
 * @returns {import("./money.d.ts").Money}
 */
export function toMoney(formatter) {
  const cached = cache.get(formatter);
  if (cached) return cached;

  const { locale, currency, maximumFractionDigits } =
    formatter.resolvedOptions();
  const code = /** @type {string} */ (currency);
  /** @param {Intl.NumberFormatOptions} options */
  const partsWith = (options) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      ...options,
    }).formatToParts(1234567.8);
  const own = formatter.formatToParts(1);
  const sign = valueOf(own, "currency");
  const narrow = valueOf(
    partsWith({ currencyDisplay: "narrowSymbol" }),
    "currency",
  );
  const marks = partsWith({
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const words = [
    sign,
    valueOf(marks, "currency"),
    narrow,
    code,
    code.toLowerCase(),
    // The first two letters of a code are its country: "US$".
    code.slice(0, 2) + narrow,
  ];
  // "kr" for "kr."
  for (const word of [...words])
    if (word.endsWith(".")) words.push(word.slice(0, -1));

  const money = {
    sign,
    isBefore:
      own.findIndex(({ type }) => type === "currency") <
      own.findIndex(({ type }) => type === "integer"),
    marks: {
      words,
      group: valueOf(marks, "group"),
      decimal: valueOf(marks, "decimal"),
      digits: maximumFractionDigits,
    },
    /** @param {number} value */
    format: (value) =>
      formatter
        .formatToParts(value)
        .map(({ type, value: text }) => {
          if (type === "currency") return "";
          return type === "literal" ? text.trim().replace(RE_BIDI, "") : text;
        })
        .join(""),
  };
  cache.set(formatter, money);
  return money;
}
