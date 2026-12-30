// @vitest-environment node
import { buildViolins } from "../../../src/viz/Chart/violin-geometry.js";
import { boxStats } from "../../../src/viz/utils/quantiles.js";
import { slotScales } from "./slot-scales";

const NUMBER = /[\d.]+/g;
const violin = (x: string, values: number[]) => ({
  x,
  values,
  ...(boxStats(values) as NonNullable<ReturnType<typeof boxStats>>),
});
/** Every point of an outline, across the slot and along the values. */
const pointsOf = (d: string) =>
  d.split("L").map((point) => (point.match(NUMBER) ?? []).map(Number));
const spanOf = (values: number[]) => [Math.min(...values), Math.max(...values)];
const widthOf = (d: string) => {
  const [from, to] = spanOf(pointsOf(d).map(([across]) => across));
  return to - from;
};

describe("buildViolins", () => {
  const scales = slotScales(["api", "web"], 130);

  test("ends at the lowest and the highest value", () => {
    const [{ d }] = buildViolins([violin("api", [2, 3, 3, 4, 40])], scales);
    const [top, bottom] = spanOf(pointsOf(d).map(([, along]) => along));

    expect(top).toBeCloseTo(scales.y.map(40), 1);
    expect(bottom).toBeCloseTo(scales.y.map(2), 1);
  });

  test("draws all on one scale, so the group that spreads more is slimmer", () => {
    const [api, web] = buildViolins(
      [violin("api", [10, 11, 12, 13, 14]), violin("web", [10, 40, 70, 100])],
      scales,
    );

    expect(widthOf(api.d)).toBeCloseTo(api.width, 0);
    expect(widthOf(web.d)).toBeLessThan(widthOf(api.d) / 4);
  });

  test("measures the density along a log axis, so equal shapes look equal", () => {
    const log = slotScales(["api", "web"], 1000, { yScale: "log" });
    const values = [1, 2, 3, 4, 6, 10];
    const [api, web] = buildViolins(
      [
        violin("api", values),
        violin(
          "web",
          values.map((ms) => ms * 100),
        ),
      ],
      log,
    );

    expect(widthOf(web.d)).toBeCloseTo(widthOf(api.d), 0);
  });

  test("draws a line for values that are all the same", () => {
    const [{ d, width }] = buildViolins([violin("api", [7, 7, 7])], scales);
    const points = pointsOf(d);

    expect(new Set(points.map(([, along]) => along)).size).toBe(1);
    expect(widthOf(d)).toBeCloseTo(width);
  });
});
