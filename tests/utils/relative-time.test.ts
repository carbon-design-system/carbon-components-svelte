// @vitest-environment node
import {
  formatRelativeTime,
  getRelativeTimeNextChange,
} from "../../src/utils/relative-time.js";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatRelativeTime", () => {
  const now = 0;

  it("goes by UTC when the engine names a host zone it rejects", () => {
    const options = new Intl.DateTimeFormat().resolvedOptions();
    const spy = vi
      .spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")
      .mockReturnValue({ ...options, timeZone: "Etc/Unknown" });
    const now = Date.UTC(2026, 0, 1, 12);

    expect(formatRelativeTime(now + 86_400_000, { now, locale: "en" })).toBe(
      "tomorrow",
    );
    spy.mockRestore();
  });

  it.each([
    [MINUTE, "in 1 minute"],
    [HOUR, "in 1 hour"],
    [DAY, "in 1 day"],
    [7 * DAY, "in 1 week"],
    [365 * DAY, "in 1 year"],
    [-365 * DAY, "1 year ago"],
  ])("formats %d ms as %s", (diff, expected) => {
    expect(
      formatRelativeTime(diff, { now, locale: "en", numeric: "always" }),
    ).toBe(expected);
  });

  // Each row is just under and just over the point where the count rounds
  // up to one of the next unit. The past reads the same distance.
  it.each([
    [59.4 * SECOND, "59 seconds"],
    [59.6 * SECOND, "1 minute"],
    [59 * MINUTE + 20 * SECOND, "59 minutes"],
    [59 * MINUTE + 40 * SECOND, "1 hour"],
    [23 * HOUR + 20 * MINUTE, "23 hours"],
    [23 * HOUR + 40 * MINUTE, "1 day"],
    [6 * DAY + 11 * HOUR, "6 days"],
    [6 * DAY + 14 * HOUR, "1 week"],
    [31 * DAY, "4 weeks"],
    [32 * DAY, "1 month"],
    [349 * DAY, "11 months"],
    [351 * DAY, "1 year"],
    [2.5 * SECOND, "3 seconds"],
  ])("rounds %d ms before picking the unit: %s", (diff, distance) => {
    const options = { now, locale: "en", numeric: "always" } as const;
    expect(formatRelativeTime(diff, options)).toBe(`in ${distance}`);
    expect(formatRelativeTime(-diff, options)).toBe(`${distance} ago`);
  });

  it.each([
    // Days are counted from midnight to midnight.
    ["2026-12-02T20:00", "2026-12-04T01:00", "in 2 days"],
    ["2026-12-02T01:00", "2026-11-30T20:00", "2 days ago"],
    ["2026-12-02T20:00", "2026-12-03T20:00", "tomorrow"],
    ["2026-12-02T00:05", "2026-12-01T00:10", "yesterday"],
    ["2026-12-02T00:05", "2026-12-02T23:50", "today"],
    ["2026-12-02T23:00", "2026-12-03T01:00", "in 2 hours"],
    // From a Friday: the week starts on Sunday in "en".
    ["2026-12-04T09:00", "2026-12-12T09:00", "next week"],
    ["2026-12-04T09:00", "2026-12-14T09:00", "in 10 days"],
    ["2026-12-06T09:00", "2026-11-28T09:00", "8 days ago"],
    ["2026-12-06T09:00", "2026-12-12T22:00", "in 6 days"],
    ["2026-12-04T09:00", "2026-12-18T09:00", "in 2 weeks"],
    ["2026-12-20T09:00", "2027-01-25T09:00", "next month"],
    ["2026-12-20T09:00", "2027-02-03T09:00", "in 6 weeks"],
    ["2026-01-01T09:00", "2026-12-20T09:00", "in 12 months"],
    ["2026-12-20T09:00", "2028-01-20T09:00", "in 13 months"],
    ["2026-06-01T09:00", "2027-06-01T09:00", "next year"],
  ])("from %s, reads %s as %s with numeric auto", (from, to, expected) => {
    const options = { now: Date.parse(`${from}Z`), locale: "en" };
    expect(formatRelativeTime(`${to}Z`, { ...options, timeZone: "UTC" })).toBe(
      expected,
    );
  });

  it.each([
    ["America/New_York", "in 2 days"],
    ["Asia/Tokyo", "tomorrow"],
  ])("goes by the calendar in %s", (timeZone, expected) => {
    // 20:00 on Wednesday to 01:00 on Friday in New York; both 14 hours on
    // in Tokyo.
    const now = Date.parse("2026-12-03T01:00:00Z");
    const target = Date.parse("2026-12-04T06:00:00Z");
    expect(formatRelativeTime(target, { now, locale: "en", timeZone })).toBe(
      expected,
    );
  });

  it.each([
    ["en-US", "in 6 days"],
    ["en-GB", "next week"],
  ])("goes by the week of %s", (locale, expected) => {
    // Sunday to the next Saturday night, which is in one week in the US.
    const now = Date.parse("2026-12-06T00:30:00Z");
    const target = Date.parse("2026-12-12T23:30:00Z");
    expect(formatRelativeTime(target, { now, locale, timeZone: "UTC" })).toBe(
      expected,
    );
  });

  it.each([
    ["2026-12-04T07:00", "floor", "in 1 day"],
    ["2026-12-03T21:00", "floor", "tomorrow"],
    ["2026-12-15T07:00", "floor", "in 12 days"],
    ["2026-12-03T21:00", "ceil", "in 2 days"],
  ] as const)("keeps the count to %s with %s", (to, round, expected) => {
    const now = Date.parse("2026-12-02T20:00Z");
    const options = { now, locale: "en", timeZone: "UTC", round };
    expect(formatRelativeTime(`${to}Z`, options)).toBe(expected);
  });

  // The past reads the same count as the future: rounding applies to the
  // distance from now.
  it.each([
    [4 * DAY + 13 * HOUR, "nearest", "5 days"],
    [4 * DAY + 13 * HOUR, "floor", "4 days"],
    [4 * DAY + HOUR, "ceil", "5 days"],
    [59.6 * SECOND, "floor", "59 seconds"],
    [6 * DAY + 23 * HOUR, "floor", "6 days"],
    [59 * MINUTE + SECOND, "ceil", "1 hour"],
    [6 * DAY + HOUR, "ceil", "1 week"],
    [34 * DAY, "floor", "4 weeks"],
    [36 * DAY, "floor", "1 month"],
    [28 * DAY + HOUR, "ceil", "1 month"],
  ] as const)("rounds %d ms with %s as %s", (diff, round, distance) => {
    const options = { now, locale: "en", numeric: "always", round } as const;
    expect(formatRelativeTime(diff, options)).toBe(`in ${distance}`);
    expect(formatRelativeTime(-diff, options)).toBe(`${distance} ago`);
  });

  it("renders the short style", () => {
    expect(
      formatRelativeTime(-5 * MINUTE, {
        now,
        locale: "en",
        style: "short",
      }),
    ).toBe("5 min. ago");
  });

  it.each([
    [-30 * SECOND, "en", "always", "now"],
    [30 * SECOND, "en", "auto", "now"],
    [-30 * SECOND, "de", "auto", "jetzt"],
    [-MINUTE, "en", "auto", "1 minute ago"],
  ] as const)(
    "with minUnit minute, formats %d ms in %s (numeric %s) as %s",
    (diff, locale, numeric, expected) => {
      expect(
        formatRelativeTime(diff, { now, locale, numeric, minUnit: "minute" }),
      ).toBe(expected);
    },
  );

  it("returns an empty string for invalid input", () => {
    expect(formatRelativeTime("not a date", { now, locale: "en" })).toBe("");
  });
});

describe("getRelativeTimeNextChange", () => {
  // Ahead, most counts drop 1 ms past the point where the distance rounds
  // to one fewer; behind, they rise on it.
  it.each([
    [
      "in 3 hours, to in 2 hours",
      3 * HOUR,
      "nearest",
      "second",
      30 * MINUTE + 1,
    ],
    ["in 2 minutes, to in 1 minute", 2 * MINUTE, "nearest", "second", 30_001],
    ["in 1 minute, to in 59 seconds", 61 * SECOND, "nearest", "second", 1501],
    ["1 minute ago, to 2 minutes ago", -MINUTE, "nearest", "second", 30_000],
    ["in 0 seconds, to 0 seconds ago", 400, "nearest", "second", 401],
    [
      "in 4 days, to in 3 days (floor)",
      4.5 * DAY,
      "floor",
      "second",
      12 * HOUR + 1,
    ],
    [
      "4 days ago, to 5 days ago (floor)",
      -4.5 * DAY,
      "floor",
      "second",
      12 * HOUR,
    ],
    ["in 5 days, to in 4 days (ceil)", 4 * DAY + HOUR, "ceil", "second", HOUR],
    ["now, to 1 minute ago", 30 * SECOND, "nearest", "minute", 90_000],
    ["in 1 minute, to now", 70 * SECOND, "nearest", "minute", 10_001],
  ] as const)("waits for %s", (_, diff, round, minUnit, wait) => {
    expect(
      getRelativeTimeNextChange(diff, { round, minUnit, numeric: "always" }),
    ).toBe(wait);
  });

  // For differences across every unit, the text holds until 1 ms before
  // the wait ends, and changes once it does.
  const diffs: number[] = [0];
  for (let diff = 1; diff < 3 * 365 * DAY; diff = Math.ceil(diff * 1.37) + 7) {
    diffs.push(diff, -diff);
  }
  it.each([
    ["nearest", "second"],
    ["floor", "second"],
    ["ceil", "second"],
    ["nearest", "minute"],
    ["floor", "minute"],
    ["ceil", "minute"],
  ] as const)("matches the text's changes with %s and %s", (round, minUnit) => {
    const options = {
      locale: "en",
      numeric: "always",
      round,
      minUnit,
    } as const;
    for (const diff of diffs) {
      const wait = getRelativeTimeNextChange(diff, options);
      const text = formatRelativeTime(diff, { ...options, now: 0 });
      expect(wait).toBeGreaterThanOrEqual(1);
      expect(formatRelativeTime(diff, { ...options, now: wait - 1 })).toBe(
        text,
      );
      expect(formatRelativeTime(diff, { ...options, now: wait })).not.toBe(
        text,
      );
    }
  });

  it.each([
    ["nearest", "UTC"],
    ["floor", "Asia/Kathmandu"],
    ["ceil", "America/New_York"],
    ["nearest", "America/New_York"],
  ] as const)(
    "with numeric auto, the text holds until then with %s in %s",
    (round, timeZone) => {
      // The day before the clocks go forward in New York.
      const now = Date.parse("2026-03-07T21:17:00Z");
      const options = { locale: "en", round, timeZone } as const;
      for (const diff of diffs) {
        const target = now + diff;
        const wait = getRelativeTimeNextChange(diff, { ...options, now });
        const text = formatRelativeTime(target, { ...options, now });
        for (const part of [0.25, 0.5, 0.75, 1]) {
          const later = now + Math.floor((wait - 1) * part);
          expect(formatRelativeTime(target, { ...options, now: later })).toBe(
            text,
          );
        }
      }
    },
  );
});
