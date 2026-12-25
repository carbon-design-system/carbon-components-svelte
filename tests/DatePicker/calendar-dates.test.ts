import {
  compareDays,
  formatDate,
  getCalendarLocale,
  isMonthFirst,
  isoWeek,
  parseDate,
  parseTypedDate,
} from "../../src/DatePicker/calendar-dates.js";

const en = getCalendarLocale("en");
const context = (dateFormat: string, onError = vi.fn()) => ({
  l10n: en,
  dateFormat,
  onError,
});

describe("getCalendarLocale", () => {
  it("uses Carbon's single-letter weekdays for English", () => {
    expect(en.weekdays.shorthand).toEqual(["S", "M", "T", "W", "Th", "F", "S"]);
    expect(en.firstDayOfWeek).toBe(0);
  });

  it("resolves other locale keys through Intl", () => {
    const de = getCalendarLocale("de");

    expect(de.months.longhand[2]).toBe("März");
    expect(de.weekdays.longhand[1]).toBe("Montag");
    expect(de.firstDayOfWeek).toBe(1);
  });

  it("names Gregorian months for locales with another default calendar", () => {
    const gregorianJanuary = (tag: string) =>
      new Intl.DateTimeFormat(`${tag}-u-ca-gregory`, { month: "long" }).format(
        new Date(2000, 0, 1),
      );

    for (const tag of ["fa", "ar-SA"]) {
      expect(getCalendarLocale(tag).months.longhand[0]).toBe(
        gregorianJanuary(tag),
      );
    }
  });

  it("names the day periods through Intl", () => {
    const afternoon = new Date(2024, 0, 1, 14);

    expect(formatDate(afternoon, "K", getCalendarLocale("ja"))).toBe("午後");
  });

  it("merges a partial locale object over English", () => {
    const locale = getCalendarLocale({ firstDayOfWeek: 1 });

    expect(locale.firstDayOfWeek).toBe(1);
    expect(locale.months.longhand[0]).toBe("January");
  });
});

describe("formatDate", () => {
  const date = new Date(2024, 2, 5);

  it.each([
    ["m/d/Y", "03/05/2024"],
    ["n/j/y", "3/5/24"],
    ["F j, Y", "March 5, 2024"],
    ["D, M j", "T, Mar 5"],
    ["l", "Tuesday"],
    ["J", "5th"],
    ["\\W\\e\\e\\k W", "Week 10"],
  ])("formats %s", (format, expected) => {
    expect(formatDate(date, format, en)).toBe(expected);
  });
});

describe("parseDate", () => {
  it("parses by format", () => {
    const parsed = parseDate("15.03.2024", context("d.m.Y"));

    expect(parsed).toEqual(new Date(2024, 2, 15));
  });

  it("parses month names", () => {
    expect(parseDate("March 5, 2024", context("F j, Y"))).toEqual(
      new Date(2024, 2, 5),
    );
  });

  it("parses a leap day with a two-digit year", () => {
    expect(parseDate("29/02/24", context("d/m/y"))).toEqual(
      new Date(2024, 1, 29),
    );
  });

  // flatpickr misreads a 12 o'clock hour after a leading period.
  it("parses an AM/PM token that comes before the hour", () => {
    expect(parseDate("PM 12:15 10/26/2026", context("K h:i m/d/Y"))).toEqual(
      new Date(2026, 9, 26, 12, 15),
    );
  });

  it("accepts dates, timestamps, and today", () => {
    const now = new Date(2024, 2, 5, 13, 30);

    expect(parseDate(now, context("Y"), undefined, true)).toEqual(
      new Date(2024, 2, 5),
    );
    expect(parseDate(now.getTime(), context("Y"))).toEqual(now);
    expect(parseDate("today", context("Y"))?.getHours()).toBe(0);
  });

  it("reports and returns undefined for unparseable text", () => {
    const onError = vi.fn();

    expect(parseDate("not-a-date", context("m/d/Y", onError))).toBeUndefined();
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Invalid date provided: not-a-date" }),
    );
  });

  it("uses a custom parser", () => {
    const parsed = parseDate("x", {
      ...context("Y"),
      parseDate: () => new Date(2000, 0, 1),
    });

    expect(parsed).toEqual(new Date(2000, 0, 1));
  });
});

describe("parseTypedDate", () => {
  const read = (text: string, format: string, locale = "en") =>
    parseTypedDate(text, { l10n: getCalendarLocale(locale) }, format);

  it.each([
    ["12/24/2026", "m/d/Y", new Date(2026, 11, 24)],
    ["2026-12-24", "d.m.Y", new Date(2026, 11, 24)],
    ["24 december 2026", "j F Y", new Date(2026, 11, 24)],
    ["Dec 24 2026", "D, M j, Y", new Date(2026, 11, 24)],
    ["Fri, Dec 24, 2026", "D, M j, Y", new Date(2026, 11, 24)],
    ["12/24/2026 (Thu)", "m/d/Y (D)", new Date(2026, 11, 24)],
    ["2026年12月24日", "Y年m月d日", new Date(2026, 11, 24)],
    ["2026/12/24", "Y年m月d日", new Date(2026, 11, 24)],
    ["December 24th 2026", "F J Y", new Date(2026, 11, 24)],
    ["Q4 2026", "\\QQ Y", new Date(2026, 9, 1)],
    ["12/2026", "m/Y", new Date(2026, 11, 1)],
    ["02/29/2028", "m/d/Y", new Date(2028, 1, 29)],
    ["12/24/2026 9:05 PM", "m/d/Y h:i K", new Date(2026, 11, 24, 21, 5)],
  ])("reads %s as %s", (text, format, expected) => {
    expect(read(text, format)).toEqual(expected);
  });

  it.each([
    ["31/12/2026", "m/d/Y"],
    ["02/29/2026", "m/d/Y"],
    ["12/24", "m/d/Y"],
    ["12/24/20261", "m/d/Y"],
    ["2026-13-01", "m/d/Y"],
    ["12242026", "m/d/Y"],
    ["12/24/2026 25:00", "m/d/Y H:i"],
    ["", "m/d/Y"],
  ])("doesn't read %s as %s", (text, format) => {
    expect(read(text, format)).toBeUndefined();
  });

  it("reads a two-digit year as the nearest one in the past, or up to 20 ahead", () => {
    vi.useFakeTimers({ now: new Date(2026, 0, 1) });
    try {
      expect(read("05/06/85", "m/d/Y")).toEqual(new Date(1985, 4, 6));
      expect(read("05/06/46", "m/d/Y")).toEqual(new Date(2046, 4, 6));
    } finally {
      vi.useRealTimers();
    }
  });

  it("leaves every text to a custom parser", () => {
    const parseDate = vi.fn(() => undefined);
    const l10n = getCalendarLocale("en");
    expect(
      parseTypedDate("2026-12-24", { l10n, parseDate }, "m/d/Y"),
    ).toBeUndefined();
    expect(parseDate).toHaveBeenCalledWith("2026-12-24", "m/d/Y");
  });
});

describe("helpers", () => {
  it("computes the ISO week", () => {
    expect(isoWeek(new Date(2024, 0, 1))).toBe(1);
    expect(isoWeek(new Date(2021, 0, 3))).toBe(53);
  });

  it("compares by day", () => {
    expect(compareDays(new Date(2024, 2, 5, 1), new Date(2024, 2, 5, 23))).toBe(
      0,
    );
    expect(
      compareDays(new Date(2024, 2, 6), new Date(2024, 2, 5)),
    ).toBeGreaterThan(0);
  });

  it("detects locales that put the year first", () => {
    expect(isMonthFirst("en")).toBe(true);
    expect(isMonthFirst("en-GB")).toBe(true);
    expect(isMonthFirst("ja")).toBe(false);
  });
});
