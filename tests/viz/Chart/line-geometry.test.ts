import {
  buildLinePath,
  splitAt,
} from "../../../src/viz/Chart/line-geometry.js";
import {
  buildGroups,
  type ChartGroup,
  type ChartScales,
} from "../../../src/viz/Chart/model.js";

const rows = [0, 1, 2, 3, 4].map((day) => ({ day, value: day * 10 }));
const [group] = buildGroups(rows, {
  x: (row) => row.day,
  y: (row) => row.value,
  series: () => "s",
}).groups;

describe("splitAt", () => {
  test("shares the datum at the cut so the halves meet", () => {
    const { before, after } = splitAt(group, 2);
    expect(before?.xs).toEqual([0, 1, 2]);
    expect(after?.xs).toEqual([2, 3, 4]);
    expect(after?.rows[0]).toBe(rows[2]);
  });

  test("meets at the last datum before a cut between two", () => {
    const { before, after } = splitAt(group, 2.5);
    expect(before?.xs).toEqual([0, 1, 2]);
    expect(after?.xs).toEqual([2, 3, 4]);
  });

  test("a half of fewer than two points is null", () => {
    expect(splitAt(group, 0).before).toBeNull();
    expect(splitAt(group, 4).after).toBeNull();
    expect(splitAt(group, 9).before?.xs).toEqual([0, 1, 2, 3, 4]);
    expect(splitAt(group, 9).after).toBeNull();
  });
});

function makeScales(domain: [number, number], width = 568): ChartScales {
  const [d0, d1] = domain;
  const span = d1 - d0 || 1;
  return {
    x: {
      map: (v: number) => ((v - d0) / span) * width,
      invert: (px: number) => d0 + (px / width) * span,
    },
    y: {
      map: (v: number) => 200 - v,
      invert: (px: number) => 200 - px,
      start: 200,
    },
    y2: null,
    y2Ticks: [],
    y2Format: String,
    xTicks: [],
    yTicks: [],
    xFormat: String,
    yFormat: String,
    yValue: String,
    y2Value: String,
    changeValue: String,
    xLabel: String,
    step: undefined,
    kind: "linear",
    categories: [],
    bandValues: undefined,
    horizontal: false,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    plot: { x0: 0, x1: width, y0: 0, y1: 200 },
  };
}

function makeGroup(xs: number[], ys: number[]): ChartGroup<unknown> {
  return {
    key: "s",
    rows: xs,
    xs,
    ys,
    keys: xs,
    color: "currentColor",
    hidden: false,
  };
}

function countCommands(d: string): number {
  return (d.match(/[ML]/g) ?? []).length;
}

describe("buildLinePath zoom downsampling", () => {
  const n = 20_000;
  const xs = Array.from({ length: n }, (_, i) => i);
  const ys = Array.from({ length: n }, (_, i) => {
    if (i === 19_500) return 180;
    return Math.sin(i / 5) * 20 + 50;
  });
  const dense = makeGroup(xs, ys);
  const budget = 1136;

  it("spends the full budget on a zoomed 25% window", () => {
    const zoomed = buildLinePath(dense, makeScales([15_000, 20_000]), {
      budget,
    });
    expect(countCommands(zoomed)).toBe(budget);
  });

  it("keeps all visible points when zoomed inside budget", () => {
    const zoomed = buildLinePath(dense, makeScales([19_000, 20_000]), {
      budget,
    });
    // 19_000..19_999 (1,000 points) + left neighbor 18_999 = 1,001 points.
    expect(countCommands(zoomed)).toBe(1001);
    // Peak at x=19_500 (y=180 -> svg y=20) is preserved.
    expect(zoomed).toContain(",20");
  });

  it("keeps a crossing segment when no datum falls inside the window", () => {
    const sparse = makeGroup(
      Array.from({ length: 100 }, (_, i) => i * 100),
      Array.from({ length: 100 }, (_, i) => i),
    );
    const d = buildLinePath(sparse, makeScales([520, 580]), { budget: 10 });
    expect(countCommands(d)).toBe(2);
  });
});
