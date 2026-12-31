import {
  closedBands,
  hasRoomForName,
} from "carbon-components-svelte/viz/utils/closed-time.js";

const day = (iso: string) => Date.parse(`${iso}Z`);
/** Ten days, so a day is 10%. */
const DOMAIN = [day("2026-12-01T00:00"), day("2026-12-11T00:00")] as const;
const places = (closed: Parameters<typeof closedBands>[0]) =>
  closedBands(closed, DOMAIN, true).map(({ left, size }) => [
    Math.round(left * 10) / 10,
    Math.round(size * 10) / 10,
  ]);

describe("closedBands", () => {
  it("counts a day without a time to its end, and a time as it is", () => {
    expect(
      places([
        { from: "2026-12-05", to: "2026-12-06" },
        { from: "2026-12-08", to: "2026-12-08" },
        { from: "2026-12-02T12:00Z", to: "2026-12-03T00:00Z" },
        { from: "2026-12-03T12:00Z", to: "2026-12-04" },
      ]),
    ).toEqual([
      [40, 20],
      [70, 10],
      [10 + 5, 5],
      [20 + 5, 15],
    ]);
  });

  it("keeps to the time that is shown", () => {
    expect(
      places([
        { from: "2026-11-28", to: "2026-12-01" },
        { from: "2026-12-10", to: "2027-01-03" },
        { from: "2026-11-01", to: "2026-11-30" },
        { from: "2026-12-11", to: "2026-12-12" },
        { from: "2026-12-09", to: "2026-12-07" },
        { from: "soon", to: "2026-12-07" },
      ]),
    ).toEqual([
      [0, 10],
      [90, 10],
    ]);
  });
});

describe("hasRoomForName", () => {
  const [band] = closedBands(
    [{ from: "2026-12-03", to: "2026-12-06", label: "Freeze" }],
    DOMAIN,
    true,
  );

  it.each([
    ["with room", 400, null, true],
    ["too narrow", 100, null, false],
    ["today before it", 400, [30, 70], true],
    ["the flag of today reaches into it", 400, [60, 100], false],
    ["today in it", 400, [230, 270], false],
  ] as const)("%s", (_, width, taken, expected) => {
    expect(hasRoomForName(band, width, taken)).toBe(expected);
  });
});
