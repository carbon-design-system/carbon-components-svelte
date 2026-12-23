// @vitest-environment node
import {
  countSelectedRows,
  getSelectedRowIds,
  type RowSelection,
  selectAllRows,
  updateSelectedRows,
} from "../../src/utils/row-selection.js";

const page1 = [{ id: "a" }, { id: "b" }];
const page2 = [{ id: "c" }, { id: "d" }];

describe("row selection", () => {
  it("keeps the ids of other pages when rows are checked by hand", () => {
    let selection: RowSelection = { mode: "some", ids: [] };
    selection = updateSelectedRows(selection, page1, ["b"]);
    selection = updateSelectedRows(selection, page2, ["d", "c"]);
    expect(selection).toEqual({ mode: "some", ids: ["b", "c", "d"] });
    expect(getSelectedRowIds(selection, page1)).toEqual(["b"]);

    selection = updateSelectedRows(selection, page2, []);
    expect(selection).toEqual({ mode: "some", ids: ["b"] });
    expect(countSelectedRows(selection)).toBe(1);
  });

  it("selects every match but the rows that were cleared", () => {
    const filters = { status: "waiting" };
    let selection: RowSelection = selectAllRows(filters, 620);
    expect(countSelectedRows(selection)).toBe(620);
    expect(getSelectedRowIds(selection, page2)).toEqual(["c", "d"]);

    selection = updateSelectedRows(selection, page1, ["a"]);
    selection = updateSelectedRows(selection, page2, ["d"]);
    expect(selection).toEqual({
      mode: "all",
      filters,
      except: ["b", "c"],
      total: 620,
    });
    expect(countSelectedRows(selection)).toBe(618);
    expect(getSelectedRowIds(selection, page1)).toEqual(["a"]);

    selection = updateSelectedRows(selection, page1, ["a", "b"]);
    expect(countSelectedRows(selection)).toBe(619);
  });
});
