// @vitest-environment node
import { datePresets } from "../../src/DateRangePicker/date-presets.js";
import {
  countDays,
  presetRange,
  rangeBefore,
  readDay,
} from "../../src/DateRangePicker/date-range.js";

const day = (year: number, month: number, date: number) =>
  new Date(year, month - 1, date);

// A Wednesday.
const context = { today: new Date(2026, 9, 28, 15, 30), firstDayOfWeek: 1 };
const january = { ...context, today: day(2026, 1, 15) };

describe("datePresets", () => {
  it.each([
    [
      "lastDays counts today",
      datePresets.lastDays(7)(context),
      [day(2026, 10, 22), day(2026, 10, 28)],
    ],
    [
      "thisWeek starts on firstDayOfWeek",
      datePresets.thisWeek(context),
      [day(2026, 10, 26), day(2026, 11, 1)],
    ],
    [
      "lastWeek is the seven days before it",
      datePresets.lastWeek(context),
      [day(2026, 10, 19), day(2026, 10, 25)],
    ],
    [
      "lastMonth crosses the year",
      datePresets.lastMonth(january),
      [day(2025, 12, 1), day(2025, 12, 31)],
    ],
    [
      "thisQuarter is three whole months",
      datePresets.thisQuarter(context),
      [day(2026, 10, 1), day(2026, 12, 31)],
    ],
    [
      "lastQuarter crosses the year",
      datePresets.lastQuarter(january),
      [day(2025, 10, 1), day(2025, 12, 31)],
    ],
  ])("%s", (_, actual, expected) => {
    expect(actual).toEqual(expected);
  });
});

describe("presetRange", () => {
  const month = { id: "m", label: "Month", value: datePresets.thisMonth };

  it("cuts to the limits", () => {
    expect(
      presetRange(month, context, {
        min: day(2026, 10, 5),
        max: day(2026, 10, 28),
      }),
    ).toEqual({ from: day(2026, 10, 5), to: day(2026, 10, 28) });
  });

  it.each([
    ["nothing is left", { max: day(2026, 9, 30) }],
    ["it is longer than allowed", { maxRangeDays: 30 }],
  ])("gives nothing when %s", (_, limits) => {
    expect(presetRange(month, context, limits)).toBeUndefined();
  });
});

describe("readDay", () => {
  it("reads a local day", () => {
    expect(readDay("2026-12-02")).toEqual(day(2026, 12, 2));
  });

  it.each(["2026-02-30", "12/02/2026", "", undefined])("refuses %s", (text) => {
    expect(readDay(text)).toBeUndefined();
  });
});

describe("rangeBefore", () => {
  it("has as many days, over a change of the clocks", () => {
    const range = { from: day(2026, 10, 20), to: day(2026, 11, 10) };
    const before = rangeBefore(range);
    expect(before).toEqual({ from: day(2026, 9, 28), to: day(2026, 10, 19) });
    expect(countDays(before)).toBe(countDays(range));
  });
});
