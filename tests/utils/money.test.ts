import { toMoney } from "carbon-components-svelte/utils/money.js";
import { readNumber } from "carbon-components-svelte/utils/read-number.js";

const formatter = (
  currency: string,
  locale: string,
  currencyDisplay: "narrowSymbol" | "code" = "narrowSymbol",
) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay,
  });

describe("toMoney", () => {
  it.each<[text: string, currency: string, locale: string, number | null]>([
    ["US$12.50", "USD", "en-US", 12.5],
    ["A$12.50", "USD", "en-US", null],
    ["12.50 USD", "EUR", "en-US", null],
    ["eur 12.50", "EUR", "en-US", 12.5],
    ["1.234,50 kr", "DKK", "da-DK", 1234.5],
    ["CHF 1’234.50", "CHF", "de-CH", 1234.5],
    ["￥48，200", "JPY", "ja-JP", 48200],
    ["١٬٢٣٤٫٥٠", "EGP", "ar-EG", 1234.5],
    ["48.200", "EUR", "de-DE", 48200],
    ["48.200", "EUR", "en-US", null],
    ["12.345", "JPY", "en-US", null],
    ["1.234", "KWD", "en-US", 1.234],
  ])(
    "gives the marks to read %j in %s and %s",
    (text, currency, locale, value) => {
      const { marks } = toMoney(formatter(currency, locale));
      expect(readNumber(text, marks)).toBe(value);
    },
  );

  it("formats text that reads back in every locale", () => {
    const wrong: string[] = [];
    for (const locale of [
      "en-US",
      "en-IN",
      "de-DE",
      "de-AT",
      "de-CH",
      "fr-FR",
      "fr-CH",
      "es-ES",
      "pl-PL",
      "pt-BR",
      "pt-PT",
      "da-DK",
      "sv-SE",
      "nb-NO",
      "ja-JP",
      "hi-IN",
      "ar-EG",
      "ar-AE",
      "he-IL",
      "fa-IR",
      "bn-BD",
      "my-MM",
      "dz-BT",
      "sat-IN",
      "ff-Adlm-GN",
      "tr-TR",
      "ru-RU",
    ]) {
      for (const currency of [
        "EUR",
        "USD",
        "CHF",
        "DKK",
        "EGP",
        "JPY",
        "KWD",
      ]) {
        for (const display of ["narrowSymbol", "code"] as const) {
          const format = formatter(currency, locale, display);
          const money = toMoney(format);
          for (const value of [0, 5, 1234, -48200, 1234567]) {
            for (const text of [money.format(value), format.format(value)])
              if (readNumber(text, money.marks) !== value)
                wrong.push(`${locale} ${currency} ${value}: ${text}`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
