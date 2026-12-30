// @vitest-environment node
import { buildBoxes } from "../../../src/viz/Chart/box-geometry.js";
import { slotScales } from "./slot-scales";

const box = {
  q1: 20,
  median: 30,
  q3: 50,
  whiskerLow: 10,
  whiskerHigh: 80,
  outliers: [95],
};
const boxes = ["api", "web", "gone"].map((x) => ({ x, ...box }));

describe("buildBoxes", () => {
  test("centers a box on its slot, and leaves out a group with none", () => {
    const scales = slotScales(["api", "web"], 100);
    const shapes = buildBoxes(boxes, scales);

    expect(shapes.map(({ center }) => center)).toEqual([
      scales.x.map(0),
      scales.x.map(1),
    ]);
    expect(shapes[0]).toMatchObject({
      median: scales.y.map(30),
      boxStart: scales.y.map(50),
      outliers: [scales.y.map(95)],
    });
    expect(shapes[0].boxLength).toBeCloseTo(
      scales.y.map(20) - scales.y.map(50),
    );
  });

  test("keeps the padding, up to the widest box", () => {
    const scales = slotScales(["api", "web"], 100);

    expect(buildBoxes(boxes, scales, { maxBoxWidth: 20 })[0].width).toBe(20);
    expect(
      buildBoxes(boxes, scales, { maxBoxWidth: 1000, padding: 0.5 })[0].width,
    ).toBeCloseTo((scales.step ?? 0) * 0.5);
  });
});
