// @vitest-environment node
import {
  timeAxis,
  timeTickFormat,
  timeTicks,
} from "../../../src/viz/utils/time-ticks.js";

describe("timeTicks", () => {
  test("a year span gives month ticks on the 1st", () => {
    const start = Date.UTC(2023, 0, 1);
    const end = Date.UTC(2024, 0, 1);
    const result = timeTicks(start, end, 6, { utc: true });
    expect(result.interval).toBe("month");
    expect(result.values).toEqual(
      [0, 3, 6, 9, 12].map((month) => Date.UTC(2023, month)),
    );
  });

  test("an 8 hour span gives a tick every hour", () => {
    const start = Date.UTC(2024, 0, 1, 0, 0, 0);
    const end = Date.UTC(2024, 0, 1, 8, 0, 0);
    const result = timeTicks(start, end, 6, { utc: true });
    expect(result.interval).toBe("hour");
    expect(result.values).toHaveLength(9);
  });

  test("spans from 10 seconds to 50 years always produce 2-12 ascending ticks within bounds", () => {
    const start = Date.UTC(2020, 0, 1);
    const maxSpan = 50 * 365 * 24 * 3600 * 1000;
    let span = 10 * 1000;
    let iterations = 0;
    while (span <= maxSpan) {
      const end = start + span;
      const result = timeTicks(start, end, 6, { utc: true });
      expect(result.values.length).toBeGreaterThanOrEqual(2);
      expect(result.values.length).toBeLessThanOrEqual(12);
      for (let i = 1; i < result.values.length; i++) {
        expect(result.values[i]).toBeGreaterThan(result.values[i - 1]);
      }
      for (const value of result.values) {
        expect(value).toBeGreaterThanOrEqual(start);
        expect(value).toBeLessThanOrEqual(end);
      }
      span *= 3;
      iterations++;
    }
    expect(iterations).toBeGreaterThan(10);
  });

  test("a 50 year span gives a tick every 10 years, on Jan 1", () => {
    const start = Date.UTC(2000, 0, 1);
    const end = Date.UTC(2050, 0, 1);
    const result = timeTicks(start, end, 6, { utc: true });
    expect(result.interval).toBe("year");
    expect(result.values).toEqual(
      [2000, 2010, 2020, 2030, 2040, 2050].map((year) => Date.UTC(year, 0)),
    );
  });

  test("a 2-day step restarts at the 1st of a new month", () => {
    const start = Date.UTC(2024, 0, 25);
    const end = start + 900_000_000;
    const result = timeTicks(start, end, 6, { utc: true });
    expect(result.interval).toBe("day");
    expect(result.step).toBe(2);
    // January 25, 27, 29 and 31, then February 1 and 3.
    expect(result.values).toEqual(
      [25, 27, 29, 31, 32, 34].map((day) => Date.UTC(2024, 0, day)),
    );
  });

  test("reversed bounds give the same result as ascending bounds", () => {
    const start = Date.UTC(2024, 0, 1);
    const end = Date.UTC(2024, 0, 10);
    expect(timeTicks(end, start, 6, { utc: true })).toEqual(
      timeTicks(start, end, 6, { utc: true }),
    );
  });

  test("start === end returns that one value", () => {
    const t = Date.UTC(2024, 0, 1);
    expect(timeTicks(t, t, 6, { utc: true }).values).toEqual([t]);
  });

  test("non-finite bounds return an empty values array", () => {
    expect(timeTicks(Number.NaN, Date.UTC(2024, 0, 1)).values).toEqual([]);
  });

  test("local time: starts inside the hour that repeats when the clocks go back", () => {
    const { TZ } = process.env;
    process.env.TZ = "America/Los_Angeles";
    try {
      // 1:20 standard time, the second time that day.
      const start = Date.UTC(2026, 10, 1, 9, 20);
      const { values } = timeTicks(start, start + 7_200_000, 8);
      expect(values[0]).toBe(Date.UTC(2026, 10, 1, 9, 30));
    } finally {
      process.env.TZ = TZ ?? "UTC";
    }
  });

  test("local time: hour ticks stay on midnight and noon past a clock change", () => {
    const { TZ } = process.env;
    process.env.TZ = "America/New_York";
    try {
      for (const [month, day] of [
        [2, 7],
        [9, 31],
      ]) {
        const { interval, values } = timeTicks(
          new Date(2026, month, day),
          new Date(2026, month, day + 3),
          6,
        );
        expect(interval).toBe("hour");
        expect(values.map((value) => new Date(value).getHours())).toEqual([
          0, 12, 0, 12, 0, 12, 0,
        ]);
      }
    } finally {
      process.env.TZ = TZ ?? "UTC";
    }
  });

  test("local time: a 5-day span puts every daily tick at local midnight", () => {
    const start = new Date(2024, 0, 1).getTime();
    const end = new Date(2024, 0, 6).getTime();
    const result = timeTicks(start, end, 6);
    expect(result.values.length).toBeGreaterThan(0);
    for (const value of result.values) {
      const date = new Date(value);
      expect(date.getHours()).toBe(0);
      expect(date.getMinutes()).toBe(0);
    }
  });
});

describe("timeAxis", () => {
  const labels = (from: string, to: string, width: number) =>
    timeAxis([Date.parse(from), Date.parse(to)], width, {
      measure: (text) => text.length * 6.5,
      locale: "en-US",
      utc: true,
    }).map(({ label }) => label.replace(/\s/g, " "));

  it("says the date at a midnight within the axis", () => {
    expect(labels("2026-12-07T20:00Z", "2026-12-08T05:00Z", 300)).toEqual([
      "9 PM",
      "Dec 8",
      "3 AM",
    ]);
    // At either end, there is one day only.
    expect(labels("2026-12-08T00:00Z", "2026-12-09T00:00Z", 480)).toEqual([
      "12 AM",
      "6 AM",
      "12 PM",
      "6 PM",
      "12 AM",
    ]);
  });

  it("has two labels where the width has room for two", () => {
    expect(labels("2026-12-08T00:00Z", "2026-12-14T14:00Z", 120)).toEqual([
      "Dec 9",
      "Dec 13",
    ]);
    expect(labels("2026-12-08T00:00Z", "2026-12-14T14:00Z", 30)).toHaveLength(
      1,
    );
  });
});

describe("timeTickFormat", () => {
  test.each([
    ["day", "Jun 15"],
    ["month", "Jun"],
    ["year", "2026"],
  ] as const)("formats a %s tick as %s", (interval, expected) => {
    const format = timeTickFormat(interval, "en-US", { utc: true });
    expect(format(Date.UTC(2026, 5, 15))).toBe(expected);
  });

  test.each([
    ["en-GB", "02:00"],
    ["es", "02:00"],
    ["de", "02 Uhr"],
    ["en-US", "2 AM"],
  ])("writes an hour in %s as a time of day", (locale, expected) => {
    const format = timeTickFormat("hour", locale, { utc: true });
    expect(format(Date.UTC(2026, 5, 15, 2)).replace(/\s/g, " ")).toBe(expected);
  });
});
