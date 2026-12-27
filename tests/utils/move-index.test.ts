// @vitest-environment node
import { moveIndex, nextEnabledIndex } from "../../src/utils/move-index.js";

describe("moveIndex", () => {
  it("moves forward and backward within range", () => {
    expect(moveIndex(0, 1, 3)).toBe(1);
    expect(moveIndex(2, -1, 3)).toBe(1);
  });

  it("wraps from last to first and first to last", () => {
    expect(moveIndex(2, 1, 3)).toBe(0);
    expect(moveIndex(0, -1, 3)).toBe(2);
  });

  it("treats -1 as 'nothing selected': step up lands on last, down on first", () => {
    expect(moveIndex(-1, 1, 3)).toBe(0);
    expect(moveIndex(-1, -1, 3)).toBe(2);
  });

  it("returns -1 for an empty range", () => {
    expect(moveIndex(0, 1, 0)).toBe(-1);
    expect(moveIndex(0, -1, 0)).toBe(-1);
  });
});

describe("nextEnabledIndex", () => {
  /** One item per character: `x` is disabled, `-` is enabled. */
  const items = (pattern: string) =>
    [...pattern].map((char) => ({ disabled: char === "x" }));

  it.each([
    ["moves to the next enabled neighbor", "---", 0, 1, 1],
    ["skips a run of disabled items", "-xx-", 0, 1, 3],
    ["wraps past the end, skipping disabled", "--x", 1, 1, 0],
    ["wraps backward past the start", "x--", 1, -1, 2],
    ["keeps the index when every item is disabled", "xxx", 1, 1, 1],
    ["lands on the first enabled item from -1", "x--", -1, 1, 1],
  ] as const)("%s", (_, pattern, index, step, expected) => {
    expect(nextEnabledIndex({ items: items(pattern), index, step })).toBe(
      expected,
    );
  });

  it("supports a custom isDisabled predicate", () => {
    const data = [{ ok: true }, { ok: false }, { ok: true }];
    const result = nextEnabledIndex({
      items: data,
      index: 0,
      step: 1,
      isDisabled: (item) => !item.ok,
    });
    expect(result).toBe(2);
  });

  it("returns the original index for an empty items array", () => {
    expect(nextEnabledIndex({ items: [], index: -1, step: 1 })).toBe(-1);
  });

  it.each([
    ["clamps at the end instead of wrapping", "---", 2, 2],
    ["skips disabled items while clamping", "-x-", 0, 2],
    ["keeps the index when clamping finds no enabled item", "-xx", 1, 1],
  ])("%s when wrap is false", (_, pattern, index, expected) => {
    expect(
      nextEnabledIndex({ items: items(pattern), index, step: 1, wrap: false }),
    ).toBe(expected);
  });
});
