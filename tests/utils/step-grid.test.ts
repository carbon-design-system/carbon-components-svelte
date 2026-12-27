// @vitest-environment node
import {
  countStep,
  getStepColumns,
  getStretches,
} from "../../src/utils/step-grid.js";

const groups = [{ id: "done" }, { id: "half" }, { id: "none" }];

describe("getStepColumns", () => {
  it("puts neighbors of a group together and unlisted groups last", () => {
    const items = [
      { id: 1, group: "none" },
      { id: 2 },
      { id: 3, group: "done" },
      { id: 4, group: "gone" },
      { id: 5, group: "none" },
    ];
    const { columns, runs } = getStepColumns(items, groups);

    expect(columns.map(({ id }) => id)).toEqual([3, 1, 5, 2, 4]);
    expect(runs).toEqual([
      { group: { id: "done" }, start: 0, count: 1 },
      { group: { id: "none" }, start: 1, count: 2 },
      { group: undefined, start: 3, count: 2 },
    ]);
  });
});

describe("countStep", () => {
  it("counts a missing share as not begun", () => {
    expect(
      countStep([{ shares: [1, 0.4] }, { shares: [1] }, { shares: [0, 0] }], 1),
    ).toEqual({ done: 0, partial: 1, empty: 2 });
  });
});

describe("getStretches", () => {
  it("splits ids that aren't neighbors, in any order", () => {
    const list = ["a", "b", "c", "d"].map((id) => ({ id }));
    expect(getStretches(list, ["d", "b", "a", "x"])).toEqual([
      { start: 0, end: 2 },
      { start: 3, end: 4 },
    ]);
  });
});
