// @vitest-environment node
import { matchesFilters } from "../../../src/DataTable/column-filters.js";
import {
  countLeft,
  profileColumn,
} from "../../../src/viz/ColumnProfile/column-profile.js";

const column = (values: ReadonlyArray<unknown>) => {
  const rows = values.map((v, id) => ({ id, v }));
  return { rows, ...profileColumn(rows, { key: "v" }) };
};

describe("profileColumn", () => {
  it.each([
    ["whole numbers", Array.from({ length: 101 }, (_, i) => i)],
    ["cents", Array.from({ length: 200 }, (_, i) => (i * 37) / 100)],
    ["below zero", [-5.5, -2.25, 0, 3, 14.75, 30]],
    ["an edge at the end", [0, 13, 25, 60, 120]],
    ["times in ms", [1.7e12, 1.7e12 + 5e9, 1.71e12]],
    ["a few cents", [0.01, 0.02, 0.03, 0.05]],
    ["tenths that are close", [6.8, 6.9, 7, 7.1, 7.2]],
    ["products", [1.1 * 3, 10, 20, 30, 40, 50, 59.97, 100]],
    ["products around zero", [-0.3, 0, 1.1 * 0.2, 0.55, 0.6]],
  ])(
    "puts each of %s in one range, and its filter finds the same",
    (_, values) => {
      const { rows, data } = column(values);
      expect(data.type).toBe("number");
      expect(data.bars.length).toBeGreaterThan(1);
      expect(data.bars.length).toBeLessThanOrEqual(12);
      expect(data.bars.reduce((sum, bar) => sum + bar.total, 0)).toBe(
        rows.length,
      );
      for (const { filter, total } of data.bars) {
        expect(Number(filter.values[0])).toBeLessThanOrEqual(
          Number(filter.values[1]),
        );
        expect(
          rows.filter((row) => matchesFilters(row, [filter])),
        ).toHaveLength(total);
      }
    },
  );

  it("names a range by its round edges and ends its filter before the next", () => {
    const { data } = column([1200, 9999, 14_999, 15_000, 50_065]);
    expect(data.bars[1]).toEqual({
      filter: { key: "v", op: "between", values: [5000, 9999] },
      range: [5000, 10_000],
      total: 1,
    });
  });

  it("doesn't count zeros as missing", () => {
    const { data, members } = column([0, 0, 5, null, Number.NaN]);
    expect(data.missing).toBe(2);
    expect(data.bars.at(-1)).toMatchObject({ total: 2 });
    expect(members.at(-1)?.map(({ id }) => id)).toEqual([3, 4]);
  });

  it("gives each of a few whole numbers a bar", () => {
    const { data } = column([1, 5, 5, 3]);
    expect(
      data.bars.map(({ filter, total }) => [filter.values, total]),
    ).toEqual([
      [[1], 1],
      [[2], 0],
      [[3], 1],
      [[4], 0],
      [[5], 2],
    ]);
  });

  it.each([
    ["months", ["2026-01-31", "2026-12-01"], 12, ["2026-02-01", "2026-02-28"]],
    [
      "quarters",
      ["2025-02-10", "2027-05-01"],
      10,
      ["2025-04-01", "2025-06-30"],
    ],
    [
      "half years",
      ["2022-01-10", "2026-12-31"],
      10,
      ["2022-07-01", "2022-12-31"],
    ],
    ["years", ["2018-05-01", "2026-02-01"], 9, ["2019-01-01", "2019-12-31"]],
  ])("counts dates by %s", (_, values, length, second) => {
    const { data } = column(values);
    expect(data.type).toBe("date");
    expect(data.bars).toHaveLength(length);
    expect(data.bars[1].filter.values).toEqual(second);
    expect(data.bars.reduce((sum, bar) => sum + bar.total, 0)).toBe(2);
  });

  it("reads a date that no calendar has as text", () => {
    const { data } = column(["0000-00-00", "2026-01-02", "2026-01-02"]);
    expect(data.type).toBe("text");
  });

  it("gives each range since the year 1 its own days", () => {
    const { rows, data } = column(["0001-01-01", "1950-05-01", "2026-02-01"]);
    const starts = data.bars.map(({ filter }) => filter.values[0]);
    expect(new Set(starts).size).toBe(starts.length);
    expect(data.bars.reduce((sum, bar) => sum + bar.total, 0)).toBe(
      rows.length,
    );
  });

  it("keeps the 7 most common values and counts the others together", () => {
    const names = "aaaaabbbbccccddddeeeffghij".split("");
    const { data } = column(names);
    expect(data.bars.map(({ filter }) => filter.values)).toEqual([
      ["a"],
      ["b"],
      ["c"],
      ["d"],
      ["e"],
      ["f"],
      ["g"],
      ["h", "i", "j"],
    ]);
    expect(data.bars[7]).toMatchObject({ others: 3, total: 3 });
  });

  it("names the common values when there are many others", () => {
    const names = Array.from({ length: 60 }, (_, i) => `n${i % 40}`);
    const { data } = column([...names, null]);
    const others = data.bars[7];
    expect(others.filter).toMatchObject({ negated: true });
    expect(others.filter.values).toHaveLength(8);
    expect(others.total).toBe(60 - 14);
  });

  it("has no bars when every value is different", () => {
    const { data } = column([...Array(9).keys()].map((i) => `PO-${i}`));
    expect(data.bars).toEqual([]);
    expect(data.distinct).toBe(9);
  });

  it("counts a row for each item of its list", () => {
    const { data } = column([["a", "b"], ["a"], []]);
    expect(data.bars.map((bar) => [bar.filter.values, bar.total])).toEqual([
      [["a"], 2],
      [["b"], 1],
      [[""], 1],
    ]);
  });
});

describe("countLeft", () => {
  it("counts the rows that the other columns' filters leave", () => {
    const rows = [
      { v: "a", w: 1 },
      { v: "a", w: 2 },
      { v: "b", w: 2 },
    ];
    const { members } = profileColumn(rows, { key: "v" });
    const filters = [
      { key: "v", op: "eq" as const, values: ["b"] },
      { key: "w", op: "gte" as const, values: [2] },
    ];
    expect(countLeft(rows, members, "v", filters, [])).toEqual([1, 1]);
  });
});
