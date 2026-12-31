// @vitest-environment node
import { naturalDate } from "carbon-components-svelte/DatePicker/natural-date.js";

const day = (text: string) => {
  const [year, month, date] = text.split("-").map(Number);
  return new Date(year, month - 1, date);
};

const iso = (date: Date | undefined) =>
  date &&
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

// A Wednesday.
const TODAY = "2026-12-02";

type Options = {
  locale?: Parameters<typeof naturalDate>[1]["locale"];
  today?: string;
  firstDayOfWeek?: number;
};

const read = (
  text: string,
  { locale = "en", today = TODAY, firstDayOfWeek = 0 }: Options = {},
) =>
  iso(
    naturalDate(text, {
      today: day(today),
      locale,
      dateFormat: "m/d/Y",
      firstDayOfWeek,
    }),
  );

describe("naturalDate", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<[string, string, Options?]>([
    ["Today", "2026-12-02"],
    ["tomorrow", "2026-12-03"],
    [" In  2 weeks ", "2026-12-16"],
    ["in 2weeks", "2026-12-16"],
    ["3 days ago", "2026-11-29"],
    ["next week", "2026-12-09"],
    ["last month", "2026-11-02"],
    ["in two weeks", "2026-12-16"],
    ["in a month", "2027-01-02"],
    ["an year ago", "2025-12-02"],
    ["end of month", "2026-12-31"],
    ["end of the month", "2026-12-31"],
    // The next one after today.
    ["friday", "2026-12-04"],
    ["fri", "2026-12-04"],
    ["day after tomorrow", "2026-12-04"],
    ["the day before yesterday", "2026-11-30", { locale: "de" }],
    ["wednesday", "2026-12-09"],
    ["tuesday", "2026-12-08"],
    // The day of next week.
    ["next friday", "2026-12-11"],
    ["next wednesday", "2026-12-09"],
    ["next sunday", "2026-12-06"],
    ["next sunday", "2026-12-13", { firstDayOfWeek: 1 }],
    ["next monday", "2026-12-07", { firstDayOfWeek: 1 }],
    // The last day of a shorter month.
    ["next month", "2027-02-28", { today: "2027-01-31" }],
    ["next year", "2029-02-28", { today: "2028-02-29" }],
    ["in 2 months", "2027-02-28", { today: "2026-12-31" }],
    ["übermorgen", "2026-12-04", { locale: "de" }],
    ["nachste woche", "2026-12-09", { locale: "de" }],
    ["Freitag", "2026-12-04", { locale: "de" }],
    ["fr.", "2026-12-04", { locale: "de" }],
    ["tomorrow", "2026-12-03", { locale: "de" }],
    ["mar", "2026-12-08", { locale: "fr" }],
    ["il y a 3 jours", "2026-11-29", { locale: "fr" }],
    // The apostrophe and the spaces that `Intl` writes, and the others.
    ["aujourd'hui", "2026-12-02", { locale: "fr" }],
    ["aujourd’hui", "2026-12-02", { locale: "fr" }],
    ["l´altro ieri", "2026-11-30", { locale: "it" }],
    ["п'ятниця", "2026-12-04", { locale: "uk" }],
    ["i morgon", "2026-12-03", { locale: "sv" }],
    ["imorgon", "2026-12-03", { locale: "sv" }],
    ["明後日", "2026-12-04", { locale: "ja" }],
    ["2週間後", "2026-12-16", { locale: "ja" }],
    ["金曜日", "2026-12-04", { locale: "ja" }],
    ["خلال ٣ أيام", "2026-12-05", { locale: "ar" }],
    ["خلال يومين", "2026-12-04", { locale: "ar" }],
    ["الجمعة", "2026-12-04", { locale: "ar" }],
    ["בעוד יומיים", "2026-12-04", { locale: "he" }],
    // No language for `Intl`.
    ["in 2 weeks", "2026-12-16", { locale: { firstDayOfWeek: 1 } }],
    ["in 2 weeks", "2026-12-16", { locale: "not_a_tag" }],
  ])("reads %s as %s with %j", (text, expected, options) => {
    expect(read(text, options)).toBe(expected);
  });

  it.each<[string, Options?]>([
    [""],
    ["soon"],
    ["2 weeks"],
    ["this week"],
    ["next"],
    ["next soon"],
    ["in 12345 days"],
    ["in 1 2 weeks"],
    ["in 9999 years"],
    ["2026 years ago"],
    ["t"],
    ["tomorrow at 5"],
    ["+14"],
    ["m", { locale: "de" }],
    ["übermorgen", { locale: { firstDayOfWeek: 1 } }],
    // Both tomorrow and yesterday, both in and ago.
    ["काल", { locale: "raj" }],
    ["2 दिन मे", { locale: "mai" }],
  ])("doesn't read %s with %j", (text, options) => {
    expect(read(text, options)).toBeUndefined();
  });

  it("doesn't read a word for tomorrow that ends the one for yesterday", () => {
    const words = ["परसों", "कल", "आज", "आने वाला कल", "आने वाला परसों"];
    const { format } = Intl.RelativeTimeFormat.prototype;
    vi.spyOn(Intl.RelativeTimeFormat.prototype, "format").mockImplementation(
      function (
        this: Intl.RelativeTimeFormat,
        value: number,
        unit: Intl.RelativeTimeFormatUnit,
      ) {
        return unit === "day" && Math.abs(value) <= 2
          ? words[value + 2]
          : format.call(this, value, unit);
      },
    );
    const locale = "hi-IN";
    expect(read("कल", { locale })).toBeUndefined();
    expect(read("परसों", { locale })).toBeUndefined();
    expect(read("आने वाला कल", { locale })).toBe("2026-12-03");
  });

  it.each([
    "ar",
    "cs",
    "da",
    "de",
    "el",
    "en",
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
    "th",
    "tr",
    "uk",
    "vi",
    "zh-CN",
    "zh-TW",
  ])("reads what `Intl` writes in %s", (locale) => {
    const today = day(TODAY);
    const { year, month } = { year: 2026, month: 11 };
    const wrong: string[] = [];
    const check = (text: string, expected: Date) => {
      const found = read(text, { locale });
      if (found !== iso(expected)) wrong.push(`${text} is ${found}`);
    };
    const formatters = (["auto", "always"] as const).map(
      (numeric) => new Intl.RelativeTimeFormat(locale, { numeric }),
    );
    for (const formatter of formatters) {
      for (let n = -40; n <= 40; n++) {
        if (n === 0) continue;
        check(formatter.format(n, "day"), new Date(year, month, 2 + n));
        check(formatter.format(n, "week"), new Date(year, month, 2 + n * 7));
        check(formatter.format(n, "month"), new Date(year, month + n, 2));
        check(formatter.format(n, "year"), new Date(year + n, month, 2));
      }
    }
    for (let n = 1; n <= 7; n++) {
      const date = new Date(year, month, 2 + n);
      const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" });
      check(weekday.format(date), date);
    }
    expect(today.getDay()).toBe(3);
    expect(wrong).toEqual([]);
  });
});
