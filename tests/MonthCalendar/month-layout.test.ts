import {
  addMonths,
  layoutWeek,
  toEntries,
  toIso,
  weeksOf,
} from "carbon-components-svelte/MonthCalendar/month-layout.js";

type Item = {
  id: string;
  start: string | Date;
  end?: string | Date;
  allDay?: boolean;
};

const describeEntry = (item: Omit<Item, "id">) => {
  const [entry] = toEntries([item]);
  return [
    toIso(entry.firstDay),
    toIso(entry.lastDay),
    entry.bar ? "bar" : "line",
  ];
};

const [week] = weeksOf("2027-03", 1);
const layout = (items: Item[], maxItems: number) => {
  const { parts, more } = layoutWeek(toEntries(items), week, maxItems);
  return {
    parts: parts.map(({ entry, from, to, lane }) => [
      entry.item.id,
      from,
      to,
      lane,
    ]),
    more,
  };
};

describe("month layout", () => {
  it.each([
    [{ start: "2027-03-08" }, ["2027-03-08", "2027-03-08", "bar"]],
    [
      { start: "2027-03-08", end: "2027-03-19" },
      ["2027-03-08", "2027-03-19", "bar"],
    ],
    [{ start: "2027-03-08T14:00" }, ["2027-03-08", "2027-03-08", "line"]],
    [
      { start: new Date(2027, 2, 8), end: new Date(2027, 2, 8, 9) },
      ["2027-03-08", "2027-03-08", "line"],
    ],
    [
      { start: new Date(2027, 2, 8), end: new Date(2027, 2, 9), allDay: true },
      ["2027-03-08", "2027-03-09", "bar"],
    ],
    // A shift to midnight, and one through the night.
    [
      { start: "2027-03-08T16:00", end: "2027-03-09T00:00" },
      ["2027-03-08", "2027-03-08", "line"],
    ],
    [
      { start: "2027-03-08T22:00", end: "2027-03-09T06:00" },
      ["2027-03-08", "2027-03-09", "bar"],
    ],
    // An end before the start, and one that can't be read.
    [
      { start: "2027-03-08T16:00", end: "2027-03-01T09:00" },
      ["2027-03-08", "2027-03-08", "line"],
    ],
    [{ start: "2027-03-08", end: "soon" }, ["2027-03-08", "2027-03-08", "bar"]],
  ])("reads %o", (item, expected) => {
    expect(describeEntry(item)).toEqual(expected);
  });

  it("shows a string with a time zone in local time", () => {
    const start = new Date(2027, 2, 8, 9, 30);
    const [entry] = toEntries([{ start: start.toISOString() }]);
    expect([toIso(entry.firstDay), entry.startMinutes]).toEqual([
      "2027-03-08",
      570,
    ]);
  });

  it("leaves out an item without a readable start", () => {
    expect(toEntries([{ start: "soon" }])).toEqual([]);
  });

  it("starts the weeks on the given day", () => {
    const ends = (month: string, first: number) => {
      const days = weeksOf(month, first).flat();
      return [days.length / 7, days[0].iso, days[days.length - 1].iso];
    };
    expect(ends("2027-03", 1)).toEqual([5, "2027-03-01", "2027-04-04"]);
    expect(ends("2027-03", 0)).toEqual([5, "2027-02-28", "2027-04-03"]);
    expect(ends("2027-02", 1)).toEqual([4, "2027-02-01", "2027-02-28"]);
    expect(addMonths("2027-12", 1)).toBe("2028-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
  });

  it("puts bars above lines, and the one that began first on top", () => {
    expect(
      layout(
        [
          { id: "line", start: "2027-03-02T09:00" },
          { id: "late", start: "2027-03-02", end: "2027-03-09" },
          { id: "early", start: "2027-02-20", end: "2027-03-03" },
          { id: "after", start: "2027-03-04T09:00" },
        ],
        3,
      ),
    ).toEqual({
      parts: [
        ["early", 0, 2, 0],
        ["late", 1, 6, 1],
        ["line", 1, 1, 2],
        ["after", 3, 3, 0],
      ],
      more: [0, 0, 0, 0, 0, 0, 0],
    });
  });

  it("keeps the last lane of a day free for the number of others", () => {
    expect(
      layout(
        [
          { id: "a", start: "2027-03-01", end: "2027-03-05" },
          { id: "b", start: "2027-03-01", end: "2027-03-03" },
          { id: "c", start: "2027-03-03T09:00" },
          { id: "d", start: "2027-03-05T09:00" },
        ],
        2,
      ),
    ).toEqual({
      parts: [
        ["a", 0, 4, 0],
        ["d", 4, 4, 1],
      ],
      more: [1, 1, 2, 0, 0, 0, 0],
    });
  });
});
