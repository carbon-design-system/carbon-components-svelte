// @vitest-environment node
import {
  formatDateInWords,
  formatWeekdayAndDistance,
  hasNumericDayAndMonth,
  swapDayAndMonth,
} from "carbon-components-svelte/DatePicker/date-readback.js";

describe("hasNumericDayAndMonth", () => {
  it.each([
    ["m/d/Y", true],
    ["d.m.y", true],
    ["j/n", true],
    ["d M Y", false],
    ["F j, Y", false],
    ["Y-m-d", false],
    ["m/Y", false],
    ["\\d\\a\\y m/Y", false],
  ])("%s → %s", (format, expected) => {
    expect(hasNumericDayAndMonth(format)).toBe(expected);
  });
});

describe("swapDayAndMonth", () => {
  it("swaps a day of 12 or under that differs from the month", () => {
    expect(swapDayAndMonth(new Date(2026, 3, 11))).toEqual(
      new Date(2026, 10, 4),
    );
  });

  it.each([
    ["the day is over 12", new Date(2026, 3, 13)],
    ["the day equals the month", new Date(2026, 4, 5)],
  ])("returns undefined when %s", (_name, date) => {
    expect(swapDayAndMonth(date)).toBeUndefined();
  });
});

describe("formatDateInWords", () => {
  it("writes a locale object's month name in English order", () => {
    const longhand = Array.from({ length: 12 }, (_, i) => `M${i + 1}`);
    expect(
      formatDateInWords(new Date(2026, 3, 11), {
        months: { shorthand: longhand, longhand },
      }),
    ).toBe("M4 11, 2026");
  });
});

describe("formatWeekdayAndDistance", () => {
  // Late in the day, so counting 24 hours would be a day off.
  const today = new Date(2026, 11, 2, 23, 30);

  it.each([
    { date: new Date(2026, 11, 2), locale: "en", text: "Wednesday, today" },
    { date: new Date(2026, 11, 3), locale: "en", text: "Thursday, tomorrow" },
    { date: new Date(2027, 0, 1), locale: "en", text: "Friday, in 30 days" },
    { date: new Date(2027, 0, 2), locale: "en", text: "Saturday, in 1 month" },
    {
      date: new Date(2026, 3, 1),
      locale: "en",
      text: "Wednesday, 8 months ago",
    },
    { date: new Date(2027, 11, 1), locale: "en", text: "Wednesday, in 1 year" },
    { date: new Date(2026, 11, 4), locale: "de", text: "Freitag, übermorgen" },
    { date: new Date(2026, 11, 14), locale: "zh", text: "星期一，12天后" },
    { date: new Date(2026, 11, 14), locale: {}, text: "Monday" },
  ])("says $text", ({ date, locale, text }) => {
    expect(formatWeekdayAndDistance(date, locale, today)).toBe(text);
  });
});
