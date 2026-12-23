// @vitest-environment node
import { putRowsBack, takeRows } from "../../src/utils/take-rows.js";

const rows = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
const ids = (list: ReadonlyArray<{ id: string }>) =>
  list.map(({ id }) => id).join("");

describe("takeRows and putRowsBack", () => {
  it.each([
    ["the first row", ["a"], "bcde"],
    ["neighbors, in any order", ["c", "b"], "ade"],
    ["the last rows", ["d", "e"], "abc"],
    ["every row", ["a", "b", "c", "d", "e"], ""],
  ])("puts back %s", (_, taken, expected) => {
    const { left, removed } = takeRows(rows, taken);
    expect(ids(left)).toBe(expected);
    expect(ids(putRowsBack(left, removed))).toBe("abcde");
  });

  it("keeps a row in its place when rows arrived above it", () => {
    const { left, removed } = takeRows(rows, ["c"]);
    const later = [{ id: "x" }, { id: "y" }, ...left];
    expect(ids(putRowsBack(later, removed))).toBe("xyabcde");
  });

  it("uses the old index when the row before it is gone too", () => {
    const first = takeRows(rows, ["b"]);
    const second = takeRows(first.left, ["a"]);
    expect(ids(putRowsBack(second.left, first.removed))).toBe("cbde");
  });
});
