// @vitest-environment node
import { buildCalendarGrid } from "../../../src/viz/CalendarHeatmap/calendar-grid.js";

type Row = [date: string | Date, value: number | null];

const build = (
  rows: Row[],
  options: Partial<Parameters<typeof buildCalendarGrid<Row>>[1]> = {},
) =>
  buildCalendarGrid(rows, {
    date: ([date]) => date,
    value: ([, value]) => value,
    ...options,
  });

describe("buildCalendarGrid", () => {
  const { TZ } = process.env;

  afterEach(() => {
    process.env.TZ = TZ ?? "UTC";
  });

  test.each([
    [2024, 0, 366, 53],
    [2026, 0, 365, 53],
    [2028, 6, 366, 53],
    [2028, 0, 366, 54],
  ] as const)(
    "gives %i with a week from day %i each of its %i days in %i weeks",
    (year, weekStart, length, weeks) => {
      const grid = build([], { year, weekStart });
      const days = grid.weekdays.flatMap(({ weekday, days: slots }) =>
        slots.flatMap((slot) => (slot ? [{ ...slot, weekday }] : [])),
      );
      expect(new Set(days.map(({ day }) => day)).size).toBe(length);
      expect(
        days.every(({ day, weekday }) => new Date(day).getUTCDay() === weekday),
      ).toBe(true);
      expect(grid.weeks).toBe(weeks);
      expect(grid.months.reduce((sum, month) => sum + month.weeks, 0)).toBe(
        weeks,
      );
    },
  );

  test("sums the entries of a day and skips one without a value", () => {
    const { filled, extent, year } = build([
      ["2026-03-01", 2],
      ["2026-03-01", 3],
      ["2026-03-02", null],
      ["2026-03-03", 0],
    ]);
    expect(
      filled.map(({ day, value, rows }) => [day, value, rows.length]),
    ).toEqual([
      ["2026-03-01", 5, 2],
      ["2026-03-03", 0, 1],
    ]);
    expect(extent).toEqual([0, 5]);
    expect(year).toBe(2026);
  });

  test("puts a time on the day of the reader, or of UTC", () => {
    process.env.TZ = "America/Los_Angeles";
    const late = new Date("2026-03-02T05:00Z");
    expect(build([[late, 1]]).filled[0].day).toBe("2026-03-01");
    expect(build([[late, 1]], { utc: true }).filled[0].day).toBe("2026-03-02");
    expect(build([["2026-03-02", 1]]).filled[0].day).toBe("2026-03-02");
  });
});
