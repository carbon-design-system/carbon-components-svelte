// @vitest-environment node
import { buildCandles } from "../../../src/viz/Chart/candle-geometry.js";
import { slotScales } from "./slot-scales";

const candles = [
  { x: "Mon", open: 10, high: 15, low: 8, close: 14 },
  { x: "Tue", open: 14, high: 16, low: 9, close: 10 },
  { x: "Wed", open: 10, high: 12, low: 9, close: 10 },
  { x: "Sun", open: 1, high: 2, low: 0, close: 1 },
];

const DAYS = ["Mon", "Tue", "Wed"];

describe("buildCandles", () => {
  it("draws a body from open to close inside its wick, for each category on the scale", () => {
    const shapes = buildCandles(candles, slotScales(DAYS, 16));

    expect(shapes.map(({ key, direction }) => [key, direction])).toEqual([
      ["Mon", 1],
      ["Tue", -1],
      ["Wed", 0],
    ]);
    const [monday, , wednesday] = shapes;
    expect(monday.wickHigh).toBeLessThan(monday.bodyStart);
    expect(monday.bodyStart + monday.bodyLength).toBeLessThan(monday.wickLow);
    expect(wednesday.bodyLength).toBe(1);
  });

  it("keeps a body inside its slot, and no wider than the limit", () => {
    const scales = slotScales(DAYS, 16);
    const width = (options: { maxBodyWidth: number; padding: number }) =>
      buildCandles(candles, scales, options)[0].width;

    expect(width({ maxBodyWidth: 24, padding: 0.5 })).toBe(24);
    expect(width({ maxBodyWidth: 100, padding: 0.5 })).toBeCloseTo(
      (scales.step ?? 0) / 2,
    );
  });

  it("runs along the other axis in a horizontal chart", () => {
    const [monday] = buildCandles(
      candles,
      slotScales(DAYS, 16, { orientation: "horizontal" }),
    );

    expect(monday.wickHigh).toBeGreaterThan(monday.wickLow);
  });
});
