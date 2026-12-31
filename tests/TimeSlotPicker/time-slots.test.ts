import {
  dayId,
  groupByDay,
  groupByPart,
  isRepeated,
  shownRange,
} from "carbon-components-svelte/TimeSlotPicker/time-slots.js";

const NEW_YORK = "America/New_York";
const BERLIN = "Europe/Berlin";
const at = (iso: string) => new Date(iso);
const idOf = (month: number, day: number) => dayId(new Date(2026, month, day));

describe("time slots", () => {
  it("puts a time on the day it has in the zone, in order and once", () => {
    const late = at("2026-12-10T03:30:00Z");
    const early = at("2026-12-10T02:00:00Z");
    const slots = [late, early, new Date(+late)];

    expect([...groupByDay(slots, NEW_YORK)]).toEqual([
      [idOf(11, 9), [early, late]],
    ]);
    expect([...groupByDay(slots, "Asia/Tokyo")]).toEqual([
      [idOf(11, 10), [early, late]],
    ]);
  });

  it.each([
    // The clocks go forward: midnight is an hour of UTC earlier the day after.
    [NEW_YORK, "2026-03-09T03:59:00Z", [2, 8], "2026-03-09T04:00:00Z", [2, 9]],
    [BERLIN, "2026-03-29T21:59:00Z", [2, 29], "2026-03-29T22:00:00Z", [2, 30]],
    // The clocks go back, and it is an hour later.
    [
      NEW_YORK,
      "2026-11-02T04:59:00Z",
      [10, 1],
      "2026-11-02T05:00:00Z",
      [10, 2],
    ],
    [BERLIN, "2026-10-25T22:59:00Z", [9, 25], "2026-10-25T23:00:00Z", [9, 26]],
  ] as const)(
    "ends the day of a clock change at midnight in %s",
    (zone, before, [m, d], after, [nextM, nextD]) => {
      const days = groupByDay([at(before), at(after)], zone);

      expect([...days.keys()]).toEqual([idOf(m, d), idOf(nextM, nextD)]);
    },
  );

  it("splits a day at noon and at five on the zone's clock", () => {
    const slots = ["10:59", "11:00", "15:59", "16:00"].map((time) =>
      at(`2026-12-10T${time}:00Z`),
    );
    const [ten, noon, four, five] = slots;

    expect(groupByPart(slots, BERLIN)).toEqual([
      { id: "morning", times: [ten] },
      { id: "afternoon", times: [noon, four] },
      { id: "evening", times: [five] },
    ]);
  });

  it.each([
    [NEW_YORK, "2026-11-01T04:59:00Z", false],
    [NEW_YORK, "2026-11-01T05:30:00Z", true],
    [NEW_YORK, "2026-11-01T06:30:00Z", true],
    [NEW_YORK, "2026-11-01T07:00:00Z", false],
    [BERLIN, "2026-10-25T00:30:00Z", true],
    [BERLIN, "2026-10-25T01:30:00Z", true],
    [BERLIN, "2026-03-29T01:00:00Z", false],
  ])("tells in %s whether the clock shows %s twice", (zone, time, expected) => {
    expect(isRepeated(at(time), zone)).toBe(expected);
  });

  it("gives a view that holds every day on show in every zone", () => {
    const { start, end } = shownRange(new Date(2026, 11, 1), 1);

    // November 30 to January 10, with weeks that start on Monday.
    expect(+start).toBeLessThan(+at("2026-11-30T00:00:00+14:00"));
    expect(+end).toBeGreaterThan(+at("2027-01-11T00:00:00-12:00"));
  });
});
