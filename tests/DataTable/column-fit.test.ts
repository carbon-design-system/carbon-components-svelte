// @vitest-environment node
import { fitColumns } from "carbon-components-svelte/DataTable/column-fit.js";

const columns = [
  { key: "volume", width: 100 },
  { key: "size", width: 100, priority: 2 },
  { key: "reads", width: 100, priority: 3 },
  { key: "copied", width: 100, priority: 3 },
];
const fit = (available: number, dropped: string[] = [], list = columns) => [
  ...fitColumns({ columns: list, available, dropped: new Set(dropped) }),
];

describe("fitColumns", () => {
  it("drops the highest priority first, and the last of equals", () => {
    expect(fit(400)).toEqual([]);
    expect(fit(399)).toEqual(["copied"]);
    expect(fit(299)).toEqual(["copied", "reads"]);
    expect(fit(199)).toEqual(["copied", "reads", "size"]);
  });

  it("keeps a column without a priority, even without room", () => {
    expect(fit(10)).toEqual(["copied", "reads", "size"]);
  });

  it("keeps one column when each has a priority", () => {
    const all = columns.map((column) => ({ ...column, priority: 1 }));
    expect(fit(10, [], all)).toEqual(["copied", "reads", "size"]);
  });

  it("brings a column back only with room to spare", () => {
    expect(fit(405, ["copied"])).toEqual(["copied"]);
    expect(fit(416, ["copied"])).toEqual([]);
    expect(fit(305, ["copied", "reads"])).toEqual(["copied", "reads"]);
    expect(fit(405, ["copied", "reads"])).toEqual(["copied"]);
  });
});
