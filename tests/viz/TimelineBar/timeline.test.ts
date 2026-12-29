// @vitest-environment node
import {
  dayNumber,
  timelineParts,
  timelineSpan,
  timelineTicks,
} from "carbon-components-svelte/viz/TimelineBar/timeline.js";

const iso = (day: number) =>
  new Date(day * 86_400_000).toISOString().slice(0, 10);
const TODAY = "2026-06-17";

function edges(dates: Array<string | null>, zoom?: "weeks" | "quarters") {
  const { from, to } = timelineSpan(dates, { zoom, today: TODAY });
  return [iso(from), iso(to)];
}

describe("timelineSpan", () => {
  it("covers whole quarters around the dates and today", () => {
    expect(edges([])).toEqual(["2026-04-01", "2026-10-01"]);
    expect(edges(["2025-11-20", null, "2026-07-01"])).toEqual([
      "2025-10-01",
      "2026-10-01",
    ]);
  });

  it("leaves room for the dates of the last bar in each zoom", () => {
    expect(edges(["2026-12-20"], "weeks")[1]).toBe("2027-04-01");
    expect(edges(["2026-11-20"], "weeks")[1]).toBe("2027-01-01");
    expect(edges(["2026-11-20"], "quarters")[1]).toBe("2027-07-01");
  });
});

describe("a date that stands for none", () => {
  it("doesn't stretch the axis, and leaves the bar open", () => {
    expect(edges(["0001-01-01", "9999-12-31"])).toEqual(edges([]));
    const today = dayNumber(TODAY);
    expect(
      timelineParts({ start: "2026-06-01", end: "9999-12-31", today }).kind,
    ).toBe("open");
    expect(timelineParts({ start: "0001-01-01", today }).kind).toBe("none");
  });
});

describe("timelineTicks", () => {
  const ticks = (zoom: "weeks" | "months" | "quarters") => {
    const span = timelineSpan(["2025-11-20"], { zoom, today: TODAY });
    const { units, groups } = timelineTicks(span, "en-US");
    const write = (list: typeof units) =>
      list.map(({ day, days, text }) => `${iso(day)} ${days} ${text}`);
    return { units: write(units), groups: write(groups) };
  };

  it("has a line on each Monday, under the months", () => {
    const { units, groups } = ticks("weeks");
    expect(units.slice(0, 2)).toEqual(["2025-10-06 7 6", "2025-10-13 7 13"]);
    expect(groups[0]).toBe("2025-10-01 31 October 2025");
  });

  it("has months and quarters under the part of each year", () => {
    const years = ["2025-10-01 92 2025", "2026-01-01 365 2026"];
    const months = ticks("months");
    expect(months.units.slice(2, 4)).toEqual([
      "2025-12-01 31 Dec",
      "2026-01-01 31 Jan",
    ]);
    expect(months.groups[0]).toBe(years[0]);
    const quarters = ticks("quarters");
    expect(quarters.units.slice(0, 2)).toEqual([
      "2025-10-01 92 4",
      "2026-01-01 90 1",
    ]);
    expect(quarters.groups).toEqual(years);
  });
});

describe("timelineParts", () => {
  it.each([
    ["none", undefined, "2026-06-20", false],
    ["open", "2026-03-02", null, false],
    ["late", "2026-02-09", "2026-06-16", false],
    ["done", "2026-02-09", "2026-06-16", true],
    ["active", "2026-06-17", "2026-06-18", false],
    ["planned", "2026-06-18", "2026-06-19", false],
    ["point", "2026-06-24", "2026-06-24", false],
    // Its last day isn't late yet.
    ["active", "2026-06-01", "2026-06-17", false],
  ])("is %s from %s to %s", (kind, start, end, done) => {
    const today = dayNumber(TODAY);
    expect(timelineParts({ start, end, done, today }).kind).toBe(kind);
  });
});

describe("dayNumber", () => {
  it("counts a Date on the reader's day, and reads the day of ISO text", () => {
    expect(dayNumber(new Date(2026, 5, 17, 23, 30))).toBe(dayNumber(TODAY));
    expect(dayNumber("2026-06-17T23:30:00Z")).toBe(dayNumber(TODAY));
    expect(dayNumber(null)).toBeNaN();
  });
});
