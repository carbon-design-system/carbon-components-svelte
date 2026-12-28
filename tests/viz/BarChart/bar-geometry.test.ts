import {
  buildBars,
  stackedExtent,
} from "../../../src/viz/Chart/bar-geometry.js";
import {
  buildGroups,
  buildScales,
  resolveDomain,
} from "../../../src/viz/Chart/model.js";

type Row = { q: string; s: string; v: number | null };

function setup(
  rows: Row[],
  include: number[] = [],
  hidden: string[] = [],
  orientation: "vertical" | "horizontal" = "vertical",
  domain: { yScale?: "log"; zero?: boolean; yDomain?: [number, number] } = {},
) {
  const built = buildGroups(rows, {
    x: (row) => row.q,
    y: (row) => row.v,
    series: (row) => row.s,
    hidden,
  });
  const scales = buildScales(
    resolveDomain(built, { include, ...domain }),
    { width: 440, height: 240 },
    { orientation },
  );
  return { groups: built.groups, scales };
}

const rows: Row[] = [
  { q: "Q1", s: "a", v: 10 },
  { q: "Q2", s: "a", v: 20 },
  { q: "Q1", s: "b", v: 30 },
  { q: "Q2", s: "b", v: -10 },
];

describe("buildBars", () => {
  test("returns nothing without categorical slots", () => {
    const built = buildGroups([{ x: 1, v: 2 }], {
      x: (row) => row.x,
      y: (row) => row.v,
      series: () => "s",
    });
    const scales = buildScales(resolveDomain(built, {}), {
      width: 400,
      height: 200,
    });

    expect(buildBars(built.groups, scales)).toEqual([]);
  });

  test("on a log axis: grows from the low end, and skips zero and less", () => {
    const { groups, scales } = setup(
      [
        { q: "Q1", s: "a", v: 10 },
        { q: "Q2", s: "a", v: 0 },
        { q: "Q3", s: "a", v: -4 },
        { q: "Q4", s: "a", v: 1000 },
      ],
      [],
      [],
      "vertical",
      { yScale: "log", zero: true },
    );
    const bars = buildBars(groups, scales);

    expect(bars.map((bar) => bar.value)).toEqual([10, 1000]);
    expect(bars.map((bar) => bar.y + bar.height)).toEqual([
      scales.plot.y1,
      scales.plot.y1,
    ]);
    // One decade above the low end, and three.
    expect(bars[1].height).toBeCloseTo(bars[0].height * 3);
  });

  test("grouped: series sit side by side, centered on the slot, growing from zero", () => {
    const { groups, scales } = setup(rows);
    const bars = buildBars(groups, scales, { maxBarWidth: 1000 });
    const zero = scales.y.map(0);
    const [a1, , b1] = bars;

    expect(bars).toHaveLength(4);
    expect(a1.x + a1.width).toBeLessThanOrEqual(b1.x);
    const middle = (a1.x + b1.x + b1.width) / 2;
    expect(middle).toBeCloseTo(scales.x.map(0));
    expect(a1.y + a1.height).toBeCloseTo(zero);
    expect(a1.height).toBeCloseTo(zero - scales.y.map(10));
  });

  test("a negative value hangs below the zero line", () => {
    const { groups, scales } = setup(rows);
    const negative = buildBars(groups, scales).find((bar) => bar.value === -10);

    expect(negative?.y).toBeCloseTo(scales.y.map(0));
    expect(negative?.height).toBeCloseTo(scales.y.map(-10) - scales.y.map(0));
  });

  test("stacked: series pile up in one lane, negatives below zero", () => {
    const { groups, scales } = setup(rows, stackedExtent(setup(rows).groups));
    const bars = buildBars(groups, scales, { mode: "stacked" });
    const a1 = bars.find((bar) => bar.series === "a" && bar.slot === 0);
    const b1 = bars.find((bar) => bar.series === "b" && bar.slot === 0);

    expect(a1?.x).toBe(b1?.x);
    expect(b1 && b1.y + b1.height).toBeCloseTo(a1?.y ?? Number.NaN);
    expect(b1?.y).toBeCloseTo(scales.y.map(40));
  });

  test("only the outermost part of a stack ends away from zero", () => {
    const { groups, scales } = setup(
      [
        { q: "Q1", s: "a", v: 10 },
        { q: "Q1", s: "b", v: 30 },
        { q: "Q1", s: "c", v: 0 },
        { q: "Q1", s: "d", v: -5 },
      ],
      [40, -5],
    );
    const ends = (mode: "grouped" | "stacked") =>
      buildBars(groups, scales, { mode })
        .filter((bar) => bar.height > 0)
        .map((bar) => bar.end);

    expect(ends("stacked")).toEqual([undefined, "top", "bottom"]);
    expect(ends("grouped")).toEqual(["top", "top", "bottom"]);
  });

  test("normalized: positive values in a slot fill it from 0 to 1", () => {
    const { groups, scales } = setup(rows, [], [], "vertical", {
      yDomain: [0, 1],
    });
    const slot0 = buildBars(groups, scales, {
      mode: "normalized",
    }).filter((bar) => bar.slot === 0);
    const total = slot0.reduce((sum, bar) => sum + bar.height, 0);

    expect(total).toBeCloseTo(scales.y.map(0) - scales.y.map(1));
    expect(slot0[0].height / total).toBeCloseTo(0.25);
    expect(slot0[0].value).toBe(10);
  });

  test("skips hidden series and missing values, and caps the bar width", () => {
    const { groups, scales } = setup(
      [...rows, { q: "Q3", s: "a", v: null }],
      [],
      ["b"],
    );
    const bars = buildBars(groups, scales, { maxBarWidth: 12 });

    expect(bars.map((bar) => bar.series)).toEqual(["a", "a"]);
    expect(bars.every((bar) => bar.width === 12)).toBe(true);
  });

  test("turns bars on their side in a horizontal chart", () => {
    const upright = setup(rows);
    const { groups, scales } = setup(rows, [], [], "horizontal");
    const bars = buildBars(groups, scales);
    const zero = scales.y.map(0);

    // Length runs along the value axis, thickness along the slot.
    const [a1, a2, , negative] = bars;
    expect(a1.x).toBeCloseTo(zero);
    expect(a1.width).toBeCloseTo(scales.y.map(10) - zero);
    expect(a2.width).toBeCloseTo(a1.width * 2);
    expect(a2.y).toBeGreaterThan(a1.y);
    // A negative value hangs to the left of zero.
    expect(negative.x + negative.width).toBeCloseTo(zero);
    expect(negative.x).toBeLessThan(zero);
    // Same count and keys as the upright chart.
    expect(bars.map((bar) => bar.key)).toEqual(
      buildBars(upright.groups, upright.scales).map((bar) => bar.key),
    );
    for (const bar of bars) {
      expect(bar.height).toBeLessThanOrEqual(48);
      expect(bar.y).toBeGreaterThanOrEqual(scales.plot.y0);
      expect(bar.y + bar.height).toBeLessThanOrEqual(scales.plot.y1);
    }
  });

  test("keys name the series and the datum's identity, its x by default", () => {
    const { groups, scales } = setup(rows);

    expect(buildBars(groups, scales).map((bar) => bar.key)).toEqual([
      "a:Q1",
      "a:Q2",
      "b:Q1",
      "b:Q2",
    ]);
  });
});

describe("stackedExtent", () => {
  test("is the tallest positive and negative pile, ignoring hidden series", () => {
    expect(stackedExtent(setup(rows).groups)).toEqual([-10, 40]);
    expect(stackedExtent(setup(rows, [], ["b"]).groups)).toEqual([0, 20]);
    expect(stackedExtent([])).toEqual([0, 0]);
  });
});
