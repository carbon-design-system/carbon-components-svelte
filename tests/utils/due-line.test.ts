// @vitest-environment node
import {
  fitHours,
  getDueLine,
  getFullHours,
} from "../../src/utils/due-line.js";

const at = (hour: number, minute = 0) => Date.UTC(2026, 10, 3, hour, minute);

const line = (times: Partial<Parameters<typeof getDueLine>[0]>) =>
  getDueLine({
    from: at(0),
    to: at(10),
    now: at(4),
    since: Number.NaN,
    due: Number.NaN,
    settledAt: Number.NaN,
    soon: 30,
    urgent: false,
    ...times,
  });

describe("getDueLine", () => {
  it("splits the time at now", () => {
    expect(line({ since: at(1), due: at(8) })).toEqual({
      waited: { start: 0.1, end: 0.4 },
      left: { kind: "ahead", start: 0.4, end: 0.8 },
    });
  });

  it("turns at `soon` minutes, and again at `due`", () => {
    expect(line({ due: at(4, 31) }).left?.kind).toBe("ahead");
    expect(line({ due: at(4, 30) }).left?.kind).toBe("soon");
    expect(line({ due: at(4) }).left?.kind).toBe("overdue");
  });

  it("marks what is too late from `due` to now", () => {
    expect(line({ since: at(1), due: at(3) })).toEqual({
      waited: { start: 0.1, end: 0.3 },
      left: { kind: "overdue", start: 0.3, end: 0.4 },
    });
  });

  it("starts at a `since` that is still to come", () => {
    expect(line({ since: at(6), due: at(8) })).toEqual({
      waited: undefined,
      left: { kind: "ahead", start: 0.6, end: 0.8 },
    });
  });

  it("runs to the edge for a `due` after it, red if that is soon", () => {
    expect(line({ due: at(20) }).left).toEqual({
      kind: "later",
      start: 0.4,
      end: 1,
    });
    expect(line({ now: at(9, 50), due: at(10, 10) }).left?.kind).toBe("soon");
  });

  it("ends where it was settled, even past `due`", () => {
    expect(line({ since: at(1), due: at(2), settledAt: at(3) })).toEqual({
      waited: { start: 0.1, end: 0.3 },
      settled: 0.3,
    });
  });
});

describe("getFullHours", () => {
  it("counts the hours of the time zone, both ends included", () => {
    expect(getFullHours(at(7), at(9), "UTC")).toEqual([at(7), at(8), at(9)]);
    // 12:30 to 14:30 in Kolkata, 5:30 ahead.
    expect(getFullHours(at(7), at(9), "Asia/Kolkata")).toEqual([
      at(7, 30),
      at(8, 30),
    ]);
  });

  it("has none over years, such as up to a date that stands for no end", () => {
    expect(getFullHours(at(7), Date.UTC(9999, 11, 31), "UTC")).toEqual([]);
  });
});

describe("fitHours", () => {
  const fit = (width: number, now: number) => {
    const fitted = fitHours({
      width,
      hourWidth: 40,
      nowWidth: 40,
      hours: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
      now,
    });
    return { now: fitted.now * width, shown: [...fitted.shown] };
  };

  it("leaves out an hour that touches now, its neighbor or the edge", () => {
    expect(fit(500, 0.42)).toEqual({ now: 210, shown: [1, 2, 3, 6, 7, 8, 9] });
    expect(fit(200, 0.42)).toEqual({ now: 84, shown: [1, 7] });
  });

  it("moves the current time in from the edge", () => {
    expect(fit(500, 0)).toEqual({ now: 20, shown: [2, 3, 4, 5, 6, 7, 8, 9] });
    expect(fit(500, 1).now).toBe(480);
  });
});
