// @vitest-environment node
import { reorderRows } from "carbon-components-svelte/DataTable/reorder-rows.js";

const rows = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
const move = (
  ids: string[],
  to: Parameters<typeof reorderRows>[3],
  peers = rows,
) => {
  const result = reorderRows(rows, peers, ids, to);
  return (
    result && {
      ...result,
      rows: result.rows.map((row) => row.id).join(""),
    }
  );
};

describe("reorderRows", () => {
  it.each([
    [["b"], { id: "d", after: true }, "acdbe", 3],
    [["d"], { id: "b", after: false }, "adbce", 1],
    [["a"], { position: 9 }, "bcdea", 4],
    // Together, in the order they have.
    [["d", "a"], { id: "c", after: true }, "bcade", 2],
    [["a", "c"], { position: 0 }, "acbde", 0],
  ])("moves %j to %j", (ids, to, order, index) => {
    expect(move(ids, to)).toEqual({
      rows: order,
      ids: [...ids].sort(),
      index,
      position: index,
    });
  });

  it("returns null when nothing would change", () => {
    expect(move(["b"], { id: "a", after: true })).toBeNull();
    expect(move(["b"], { id: "b", after: true })).toBeNull();
    expect(move(["b"], { position: 1 })).toBeNull();
    expect(move(["x"], { position: 1 })).toBeNull();
  });

  it("leaves the places of other groups alone", () => {
    const peers = [rows[0], rows[2], rows[4]];
    expect(move(["a"], { id: "e", after: true }, peers)).toEqual({
      rows: "cbeda",
      ids: ["a"],
      index: 4,
      position: 2,
    });
  });
});
