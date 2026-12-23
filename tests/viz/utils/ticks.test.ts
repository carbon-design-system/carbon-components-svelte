import { niceDomain, tickStep } from "../../../src/viz/utils/ticks.js";

describe("tickStep", () => {
  test("returns 0 for an empty span", () => {
    expect(tickStep(5, 5)).toBe(0);
  });

  test("returns 0 for a non-finite span", () => {
    expect(tickStep(0, Number.POSITIVE_INFINITY)).toBe(0);
  });

  test("returns the distance between ticks", () => {
    expect(tickStep(0, 1, 10)).toBeCloseTo(0.1);
  });
});

describe("niceDomain", () => {
  test("widens a domain outward to tick boundaries", () => {
    expect(niceDomain(0.3, 9.7, 5)).toEqual([0, 10]);
  });

  test("keeps a reversed domain reversed", () => {
    const [lo, hi] = niceDomain(0.3, 9.7, 5);
    expect(niceDomain(9.7, 0.3, 5)).toEqual([hi, lo]);
  });

  test("is idempotent", () => {
    const once = niceDomain(0.3, 9.7, 5);
    const twice = niceDomain(once[0], once[1], 5);
    expect(twice).toEqual(once);
  });

  test("min === max returns the input unchanged", () => {
    expect(niceDomain(5, 5)).toEqual([5, 5]);
  });

  test("non-finite input returns the input unchanged", () => {
    expect(niceDomain(Number.NaN, 1)).toEqual([Number.NaN, 1]);
  });
});
