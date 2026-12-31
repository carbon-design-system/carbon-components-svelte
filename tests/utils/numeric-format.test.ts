// @vitest-environment node
import {
  clamp,
  getAffixes,
  getDefaultValue,
  isGroupedForLocale,
  parse,
  parseLocaleValue,
  roundToStep,
} from "../../src/utils/numeric-format.js";

describe("parse", () => {
  it("returns null for empty input", () => {
    expect(parse("")).toBe(null);
  });

  it("treats comma and ٫ as a decimal separator while typing", () => {
    expect(parse("1,5")).toBe(1.5);
    expect(parse("1٫5")).toBe(1.5);
  });

  it("disambiguates thousands and decimal separators on blur", () => {
    expect(parse("1.000,5", true)).toBe(1000.5);
    expect(parse("1,000.5", true)).toBe(1000.5);
  });

  it("falls back to simple separator rules with one separator type", () => {
    expect(parse("1,5", true)).toBe(1.5);
    expect(parse("1.5", true)).toBe(1.5);
  });

  it("returns null for non-numeric input", () => {
    expect(parse("abc")).toBe(null);
  });
});

describe("parseLocaleValue", () => {
  it("strips the group separator and rewrites the decimal separator", () => {
    expect(parseLocaleValue("1.234,5", ".", ",")).toBe(1234.5);
    expect(parseLocaleValue("1,234.5", ",", ".")).toBe(1234.5);
  });

  it("handles an empty group separator", () => {
    expect(parseLocaleValue("1234.5", "", ".")).toBe(1234.5);
  });

  it("returns null for empty input", () => {
    expect(parseLocaleValue("", ".", ",")).toBe(null);
  });

  // Each locale's Intl.NumberFormat renders digits in its own glyphs, with its
  // own separators.
  it.each([
    ["Arabic-Indic", "١٬٢٣٤٫٥", "٬", "٫"],
    ["Extended Arabic-Indic (Persian)", "۱٬۲۳۴٫۵", "٬", "٫"],
    ["Bengali", "১,২৩৪.৫", ",", "."],
    ["fullwidth", "１，２３４．５", "，", "．"],
    ["Burmese", "၁,၂၃၄.၅", ",", "."],
    ["Dzongkha", "༡,༢༣༤.༥", ",", "."],
    ["Adlam", "𞥑⹁𞥒𞥓𞥔.𞥕", "⹁", "."],
  ])(
    "normalizes %s digits to ASCII before parsing",
    (_, raw, group, decimal) => {
      expect(parseLocaleValue(raw, group, decimal)).toBe(1234.5);
    },
  );
});

describe("isGroupedForLocale", () => {
  const check = (
    raw: string,
    locale: string,
    options?: Intl.NumberFormatOptions,
  ) => {
    const formatter = new Intl.NumberFormat(locale, options);
    const sample = formatter.formatToParts(1234567.8);
    return isGroupedForLocale(raw, sample, getAffixes(formatter));
  };
  const usd = { style: "currency", currency: "USD" } as const;

  it.each([
    ["en-US", "1234.5"],
    ["en-US", "-1,234,567.891"],
    ["de-DE", "1.234,56"],
    ["de-DE", "1,5."],
    ["hi-IN", "12,34,567.8"],
    ["ar-EG", "١٬٢٣٤٫٥"],
    ["fr-FR", "1 234,5"],
  ])("takes %s %s", (locale, raw) => {
    expect(check(raw, locale)).toBe(true);
  });

  it("looks past the symbols of a currency", () => {
    expect(check("($1,234.50)", "en-US", usd)).toBe(true);
    expect(check("$0,75", "en-US", usd)).toBe(false);
  });

  it.each([
    ["en-US", "0,75"],
    ["en-US", "0,750"],
    ["en-US", "12,5"],
    ["en-US", ",500"],
    ["en-US", ","],
    ["en-US", "1234,567"],
    ["en-US", "1.234,56"],
    ["en-US", "12,34,567"],
    ["de-DE", "12.5"],
    ["hi-IN", "1,234,567"],
    ["fr-FR", "12 34,5"],
  ])("rejects %s %s", (locale, raw) => {
    expect(check(raw, locale)).toBe(false);
  });
});

describe("getDefaultValue", () => {
  it("prefers stepStartValue, then min, then 0", () => {
    expect(getDefaultValue(5, 0)).toBe(5);
    expect(getDefaultValue(undefined, 2)).toBe(2);
    expect(getDefaultValue(undefined, undefined)).toBe(0);
  });

  it("treats a stepStartValue of 0 as set", () => {
    expect(getDefaultValue(0, 10)).toBe(0);
  });
});

describe("clamp", () => {
  it("enforces each defined bound", () => {
    expect(clamp(5, undefined, 3)).toBe(3);
    expect(clamp(1, 2, undefined)).toBe(2);
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it("ignores undefined bounds", () => {
    expect(clamp(5, undefined, undefined)).toBe(5);
  });
});

describe("roundToStep", () => {
  it("rounds to the decimal places implied by step", () => {
    expect(roundToStep(0.1 + 0.2, 0.1)).toBe(0.3);
    expect(roundToStep(1.23456, 1)).toBe(1);
    expect(roundToStep(1.23456, 0.01)).toBe(1.23);
    expect(roundToStep(3e-7, 1e-7)).toBe(3e-7);
  });

  it("keeps the decimals of a bound that has more than step", () => {
    expect(roundToStep(1.5, 1, 0.5, undefined)).toBe(1.5);
  });
});
