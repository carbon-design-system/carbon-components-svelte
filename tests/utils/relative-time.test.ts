// @vitest-environment node
import {
  formatRelativeTime,
  getRelativeTimeRefreshMs,
} from "../../src/utils/relative-time.js";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatRelativeTime", () => {
  const now = 0;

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
    [23 * HOUR + 40 * MINUTE, "tomorrow"],
    [-(23 * HOUR + 40 * MINUTE), "yesterday"],
  ])("reads %d ms as %s with numeric auto", (diff, expected) => {
    expect(formatRelativeTime(diff, { now, locale: "en" })).toBe(expected);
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

  it("renders minutes in the past", () => {
    expect(formatRelativeTime(-5 * MINUTE, { now, locale: "en" })).toBe(
      "5 minutes ago",
    );
  });

  it("renders yesterday with numeric auto", () => {
    expect(
      formatRelativeTime(-DAY, { now, locale: "en", numeric: "auto" }),
    ).toBe("yesterday");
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

describe("getRelativeTimeRefreshMs", () => {
  it("ticks every second under a minute", () => {
    expect(getRelativeTimeRefreshMs(30 * SECOND)).toBe(1000);
  });

  it("ticks every minute under an hour", () => {
    expect(getRelativeTimeRefreshMs(30 * MINUTE)).toBe(60_000);
  });

  it("ticks every hour otherwise", () => {
    expect(getRelativeTimeRefreshMs(2 * HOUR)).toBe(3_600_000);
  });
});
