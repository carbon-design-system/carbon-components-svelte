// @vitest-environment node
import { getCalendarLocale } from "carbon-components-svelte/DatePicker/calendar-dates.js";
import {
  readTypedDate,
  type TypedDateContext,
} from "carbon-components-svelte/DatePicker/typed-date.js";

const TODAY = new Date(2026, 11, 2, 15);

type Options = Partial<TypedDateContext>;

const read = (text: string, { locale = "en", ...options }: Options = {}) =>
  readTypedDate(text, {
    format: "m/d/Y",
    locale,
    l10n: getCalendarLocale(locale),
    today: TODAY,
    ...options,
  });

const iso = (date: Date | undefined) =>
  date &&
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

const day = (text: string) => {
  const [year, month, date] = text.split("-").map(Number);
  return new Date(year, month - 1, date);
};

describe("readTypedDate", () => {
  it.each<[string, string, Options?]>([
    // Numbers
    ["4.11.27", "2027-04-11"],
    ["4 11 2027", "2027-04-11"],
    ["4.11.27", "2027-11-04", { format: "d.m.Y" }],
    ["4.11.", "2027-11-04", { format: "d.m.Y" }],
    ["12/24", "2026-12-24"],
    ["24/12/2026", "2026-12-24"],
    ["2026/12/24", "2026-12-24"],
    ["26-12-24", "2026-12-24", { format: "Y-m-d" }],
    ["24.12.2026", "2026-12-24", { format: "Y-m-d" }],
    ["2026-12-16T09:00:00Z", "2026-12-16"],
    ["2026-12-16 23:59", "2026-12-16"],
    ["12242026", "2026-12-24"],
    ["24122026", "2026-12-24"],
    ["20261224", "2026-12-24"],
    ["04112027", "2027-11-04", { format: "d/m/Y" }],
    ["04112027", "2027-04-11", { format: "Y-m-d" }],
    ["١٢/٢٤/٢٠٢٦", "2026-12-24"],
    ["۲۴ دسامبر ۲۰۲۶", "2026-12-24", { locale: "fa" }],
    // Names
    ["24 dec", "2026-12-24"],
    ["24DEC2026", "2026-12-24"],
    ["Dec 24, 2026", "2026-12-24"],
    ["dec 24 '26", "2026-12-24"],
    ["the 24th of December", "2026-12-24"],
    ["sept 3", "2027-09-03"],
    ["Thu, Dec 24, 2026", "2026-12-24"],
    // The weekday isn't checked against the date.
    ["Monday Dec 24", "2026-12-24"],
    ["4. Nov", "2027-11-04", { locale: "de" }],
    ["Do., 24. Dez. 2026", "2026-12-24", { locale: "de" }],
    ["24 Dec 2026", "2026-12-24", { locale: "de" }],
    ["3 fevrier", "2027-02-03", { locale: "fr" }],
    ["1er août 2027", "2027-08-01", { locale: "fr" }],
    ["15 AOUT", "2027-08-15", { locale: "fr" }],
    ["mar 24", "2027-03-24", { locale: "fr" }],
    ["mar. 5 janv. 2027", "2027-01-05", { locale: "fr" }],
    ["24 de diciembre de 2026", "2026-12-24", { locale: "es" }],
    ["24 декабря 2026 г.", "2026-12-24", { locale: "ru" }],
    ["5 MAYIS", "2027-05-05", { locale: "tr" }],
    ["24 aralik", "2026-12-24", { locale: "tr" }],
    ["24 בדצמבר 2026", "2026-12-24", { locale: "he" }],
    ["٢٤ ديسمبر ٢٠٢٦", "2026-12-24", { locale: "ar" }],
    ["12月24日", "2026-12-24", { locale: "ja" }],
    ["2026年12月24日(木)", "2026-12-24", { locale: "ja" }],
    ["2026년 12월 24일 목요일", "2026-12-24", { locale: "ko" }],
  ])("reads %s as %s with %j", (text, expected, options) => {
    expect(iso(read(text, options)?.date)).toBe(expected);
  });

  it.each<[string, Options?]>([
    ["soon"],
    ["friday"],
    ["dec"],
    ["dec 2026"],
    ["12/2026"],
    ["15"],
    ["+14"],
    ["12/24 at 5"],
    ["dec 24 5pm"],
    ["12:30"],
    ["45/13/2026"],
    ["122426"],
    ["12241899"],
    ["12/24/20261"],
    ["dec 24 jan 5"],
    ["1 2 3"],
    ["ma 4"],
    ["4 jui", { locale: "fr" }],
    ["12/24", { format: "m/Y" }],
  ])("doesn't read %s with %j", (text, options) => {
    expect(read(text, options)).toBeUndefined();
  });

  it.each(["02/30/2027", "30/02/2027", "feb 30", "02302027", "31 nov 2026"])(
    "says the calendar has no %s",
    (text) => {
      expect(read(text)).toEqual({ missing: true });
    },
  );

  describe("without a year", () => {
    it.each<[string, string, Options]>([
      ["dec 2", "2026-12-02", {}],
      ["dec 1", "2027-12-01", {}],
      ["mar 4", "2028-03-04", { min: day("2027-06-01") }],
      ["mar 4", "2026-03-04", { max: day("2026-12-02") }],
      ["dec 24", "2025-12-24", { max: day("2026-12-02") }],
      ["dec 24", "1999-12-24", { max: day("2000-06-01") }],
      ["jan 5", "2028-01-05", { after: day("2027-12-20") }],
      // Neither side has one, so the next one is out of the limits.
      [
        "mar 4",
        "2027-03-04",
        { min: day("2026-12-01"), max: day("2027-01-31") },
      ],
      [
        "jan 5",
        "2028-01-05",
        { after: day("2027-12-20"), max: day("2027-12-31") },
      ],
      ["feb 29", "2028-02-29", {}],
      ["feb 29", "2104-02-29", { today: day("2096-03-01") }],
      ["dec 31", "2026-12-31", { today: day("2026-12-31") }],
      ["jan 1", "2027-01-01", { today: day("2026-12-31") }],
      ["feb 29", "2028-02-29", { today: day("2028-02-29") }],
      ["feb 28", "2029-02-28", { today: day("2028-02-29") }],
    ])("reads %s as %s with %j", (text, expected, options) => {
      expect(iso(read(text, options)?.date)).toBe(expected);
    });
  });

  describe("the other reading", () => {
    it.each<[string, string | undefined, Options?]>([
      ["04/11/2027", "2027-11-04"],
      ["04112027", "2027-11-04"],
      ["4.11.2027", "2027-04-11", { format: "d.m.Y" }],
      // The other date can be in another year.
      ["04/11", "2027-11-04", { today: day("2027-06-01") }],
      ["04/13/2027", undefined],
      ["13/04/2027", undefined],
      ["04/04/2027", undefined],
      ["nov 4", undefined],
      ["2027-04-11", undefined],
      ["2027/4/11", undefined],
      ["4月11日", undefined],
    ])("of %s is %s with %j", (text, expected, options) => {
      expect(iso(read(text, options)?.other)).toBe(expected);
    });
  });

  it("takes only a year of four digits when asked", () => {
    const options = { needsFullYear: true };
    expect(read("mar 4, nov 5", { ...options, locale: "fr" })).toBeUndefined();
    expect(iso(read("dec 24, 2026", options)?.date)).toBe("2026-12-24");
  });

  // `formatToParts` writes dates in each of these languages as people do.
  it.each([
    "ar",
    "cs",
    "da",
    "de",
    "el",
    "es",
    "fa",
    "fi",
    "fr",
    "he",
    "hu",
    "it",
    "ja",
    "ko",
    "lt",
    "nb",
    "nl",
    "pl",
    "pt-BR",
    "ro",
    "ru",
    "sv",
    "tr",
    "uk",
    "vi",
    "zh-CN",
    "zh-TW",
  ])("reads the long dates of %s", (locale) => {
    const l10n = getCalendarLocale(locale);
    for (const dateStyle of ["full", "long", "medium"] as const) {
      const formatter = new Intl.DateTimeFormat(locale, {
        dateStyle,
        calendar: "gregory",
      });
      for (let month = 0; month < 12; month++) {
        const date = new Date(2027, month, 24);
        const text = formatter.format(date);
        const found = readTypedDate(text, {
          format: "Y-m-d",
          locale,
          l10n,
          today: TODAY,
        });
        expect.soft(iso(found?.date), text).toBe(iso(date));
      }
    }
  });
});
