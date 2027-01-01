import { describe, expect, it } from "vitest";
import { buildLinePath } from "../../../src/viz/Chart/line-geometry.js";
import type {
  ChartGroup,
  ChartScales,
} from "../../../src/viz/Chart/model.js";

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
  const group = makeGroup(xs, ys);
  const budget = 1136;

  it("spends the full budget on a zoomed 25% window", () => {
    const zoomed = buildLinePath(group, makeScales([15_000, 20_000]), {
      budget,
    });
    expect(countCommands(zoomed)).toBe(budget);
  });

  it("keeps every in-window point plus neighbors when zoomed inside budget", () => {
    const zoomed = buildLinePath(group, makeScales([19_000, 20_000]), {
      budget,
    });
    // 19_000..19_999 (1,000 points) + left neighbor 18_999 = 1,001 points.
    expect(countCommands(zoomed)).toBe(1001);
    // Peak at x=19_500 (y=180 -> svg y=20) is preserved.
    expect(zoomed).toContain(",20");
  });

  it("keeps a segment crossing the zoomed window when no datum falls inside", () => {
    const sparse = makeGroup(
      Array.from({ length: 100 }, (_, i) => i * 100),
      Array.from({ length: 100 }, (_, i) => i),
    );
    const d = buildLinePath(sparse, makeScales([520, 580]), { budget: 10 });
    expect(countCommands(d)).toBe(2);
  });
});
