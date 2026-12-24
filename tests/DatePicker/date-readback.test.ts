// @vitest-environment node
import {
  formatDateInWords,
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
