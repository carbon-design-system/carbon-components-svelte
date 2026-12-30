// @vitest-environment node
import { buildSwarms } from "../../../src/viz/Chart/swarm-geometry.js";
import { slotScales } from "./slot-scales";

const scales = slotScales(["api", "web"], 60);
const same = (x: string, length: number) => ({
  x,
  values: Array.from({ length }, () => 10),
});

describe("buildSwarms", () => {
  test("places a dot per value, and keeps its index in the data", () => {
    const [api, ...rest] = buildSwarms(
      [
        { x: "api", values: [10, null, 10, 20] },
        { x: "gone", values: [1] },
      ],
      scales,
    );

    expect(rest).toEqual([]);
    expect(api.dots.map(({ index, value }) => [index, value])).toEqual([
      [0, 10],
      [2, 10],
      [3, 20],
    ]);
    expect(new Set(api.dots.map(({ across }) => across)).size).toBe(2);
  });

  test("leaves out a value that a log axis has no place for", () => {
    const [{ dots }] = buildSwarms(
      [{ x: "api", values: [0, 10, -2, 20] }],
      slotScales(["api"], 60, { yScale: "log" }),
    );

    expect(dots.map(({ index }) => index)).toEqual([1, 3]);
  });

  test("shrinks the dots of every group before any two overlap", () => {
    const [api, web] = buildSwarms([same("api", 24), same("web", 1)], scales);
    const across = api.dots.map((dot) => dot.across).sort((a, b) => a - b);

    expect(api.radius).toBeLessThan(3);
    expect(web.radius).toBe(api.radius);
    for (let i = 1; i < across.length; i++) {
      expect(across[i] - across[i - 1]).toBeGreaterThan(api.radius * 2 - 0.01);
    }
  });

  test("squeezes a group that is full with the smallest dots", () => {
    const [api] = buildSwarms([same("api", 200)], scales, { padding: 0.5 });
    const half = (scales.step ?? 0) / 4;

    expect(api.radius).toBe(2);
    for (const { across } of api.dots) {
      expect(Math.abs(across - api.center)).toBeLessThanOrEqual(half - 1.99);
    }
  });
});
