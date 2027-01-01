// @vitest-environment node
import { layoutRunStrip } from "carbon-components-svelte/viz/utils/run-strip.js";

const domain = [0, 100] as const;
const places = (input: Partial<Parameters<typeof layoutRunStrip>[0]>) =>
  layoutRunStrip({ domain, ...input }).runs.map(({ pct, size }) => [pct, size]);

describe("layoutRunStrip", () => {
  it("cuts what lies outside the domain, and sorts by start", () => {
    expect(
      places({
        runs: [
          { start: 90, end: 120 },
          { start: -20, end: 10 },
          { start: -20, end: -10 },
          { start: 100, end: 120 },
          { start: 40, end: 40 },
        ],
      }),
    ).toEqual([
      [0, 10],
      [40, 0],
      [90, 10],
    ]);
  });

  it("ends what is open now, or with the domain", () => {
    const runs = [{ start: 40 }, { start: 70, end: null }];
    expect(places({ runs, now: 60 })).toEqual([
      [40, 20],
      [70, 0],
    ]);
    const toTheEnd = [
      [40, 60],
      [70, 30],
    ];
    expect(places({ runs })).toEqual(toTheEnd);
    expect(places({ runs, now: 130 })).toEqual(toTheEnd);
  });

  it("has no place for a now outside the domain", () => {
    const at = (now?: number) => layoutRunStrip({ domain, now }).nowPct;
    expect([at(), at(-1), at(0), at(60), at(101)]).toEqual([
      null,
      null,
      0,
      60,
      null,
    ]);
  });

  it("reads dates, numbers and ISO strings", () => {
    expect(
      layoutRunStrip({
        domain: ["2027-01-01", new Date("2027-01-02T00:00Z")],
        runs: [
          { start: "2027-01-01T06:00Z", end: Date.UTC(2027, 0, 1, 12) },
          { start: "soon", end: "2027-01-01T12:00Z" },
        ],
        utc: true,
      }).runs,
    ).toMatchObject([{ pct: 25, size: 25 }]);
  });
});
