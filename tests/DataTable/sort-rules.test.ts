// @vitest-environment node
import {
  setSortRule,
  sortRows,
  type SortRule,
} from "carbon-components-svelte/DataTable/sort-rules.js";

const byName: SortRule = { key: "name", direction: "ascending" };
const byAge: SortRule = { key: "age", direction: "descending" };

describe("setSortRule", () => {
  it("changes a column in its place", () => {
    expect(setSortRule([byName, byAge], "name", "descending")).toEqual([
      { key: "name", direction: "descending" },
      byAge,
    ]);
  });

  it("puts a new column in the place of all, or last with `add`", () => {
    expect(setSortRule([byName], "age", "descending")).toEqual([byAge]);
    expect(setSortRule([byName], "age", "descending", true)).toEqual([
      byName,
      byAge,
    ]);
  });

  it("removes only the column that stops sorting", () => {
    expect(setSortRule([byName, byAge], "name", "none")).toEqual([byAge]);
  });
});

describe("sortRows", () => {
  const rows = [
    { id: 1, name: "Bo", age: 30 },
    { id: 2, name: "Al", age: 20 },
    { id: 3, name: "Bo", age: 40 },
    { id: 4, name: "Al", age: 20 },
  ];
  const rule = (key: string, ascending: boolean, compare?: () => number) => ({
    key,
    path: key,
    ascending,
    direction: ascending ? ("ascending" as const) : ("descending" as const),
    compare,
  });
  const ids = (sorted: ReadonlyArray<{ id: number }>) =>
    sorted.map(({ id }) => id);

  it("goes by the next rule where rows are equal, then by their order", () => {
    expect(
      ids(sortRows(rows, [rule("name", true), rule("age", false)])),
    ).toEqual([2, 4, 3, 1]);
  });

  it("gives the table's comparator each rule, but not one with its own", () => {
    const seen = new Set<string>();
    const sorted = sortRows(
      rows,
      [rule("name", true, () => 0), rule("age", false)],
      (a, b, { key, ascending }) => {
        seen.add(`${key} ${ascending}`);
        return a - b;
      },
    );
    expect([...seen]).toEqual(["age false"]);
    expect(ids(sorted)).toEqual([3, 1, 2, 4]);
  });
});
