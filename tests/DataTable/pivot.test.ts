// @vitest-environment node
import {
  pivot,
  type PivotOptions,
} from "carbon-components-svelte/DataTable/pivot.js";

const records = [
  { bank: { name: "Nord" }, month: "Nov", reason: "AB06", n: 10 },
  { bank: { name: "Nord" }, month: "Oct", reason: "AB06", n: 20 },
  { bank: { name: "Nord" }, month: "Oct", reason: "AB06", n: 60 },
  { bank: { name: "Sur" }, month: "Oct", reason: "v1.2", n: 0 },
  { bank: { name: "Sur" }, month: "Nov", reason: "constructor", n: 5 },
  { bank: {}, month: "Oct", reason: "AB06", n: 3 },
  { bank: { name: "Sur" }, month: "Oct", reason: null, n: 2 },
];

const run = (options: Partial<PivotOptions> = {}, data: object[] = records) => {
  const table = pivot(data, {
    rows: ["bank.name", "month"],
    columns: "reason",
    value: "n",
    ...options,
  } as PivotOptions);
  const keys = table.headers.map(({ key }) => key);
  return {
    ...table,
    keys,
    names: table.headers.map(({ value }) => value),
    cells: table.rows.map((row) => keys.map((key) => row[key])),
  };
};

describe("pivot", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("has a row for each pair of fields and a column for each value", () => {
    const { keys, names, cells, rows, groupBy, totals } = run();
    expect(keys).toEqual([
      "month",
      "column:AB06",
      "column:v1.2",
      "column:constructor",
      "column:",
      "column-total",
    ]);
    expect(names).toEqual([
      "month",
      "AB06",
      "v1.2",
      "constructor",
      "None",
      "All",
    ]);
    expect(rows.map((row) => groupBy?.(row))).toEqual([
      "Nord",
      "Nord",
      "Sur",
      "Sur",
      "None",
    ]);
    expect(cells).toEqual([
      ["Nov", 10, null, null, null, 10],
      ["Oct", 80, null, null, null, 80],
      ["Nov", null, null, 5, null, 5],
      ["Oct", null, 0, null, 2, 2],
      ["Oct", 3, null, null, null, 3],
    ]);
    expect(totals).toEqual({
      "column:AB06": 93,
      "column:v1.2": 0,
      "column:constructor": 5,
      "column:": 2,
      "column-total": 100,
    });
  });

  it.each([
    ["average", 30, 93 / 4, 100 / 7],
    ["min", 10, 3, 0],
    ["max", 60, 60, 60],
    ["count", 3, 4, 7],
  ] as const)(
    "takes the %s of the records, not of the cells",
    (summary, group, column, all) => {
      const { headers, rows, totals } = run({ summary });
      const [, ab06] = headers;
      assert(typeof ab06.summary === "function");
      expect(ab06.summary(rows.slice(0, 2))).toBe(group);
      expect(totals["column:AB06"]).toBeCloseTo(column);
      expect(totals["column-total"]).toBeCloseTo(all);
    },
  );

  it.each([
    ["row", 1, 1, 0.4],
    ["column", 10 / 93, 90 / 93, 1],
    ["all", 0.1, 0.9, 0.02],
  ] as const)(
    "shows shares of the %s, and amounts as totals",
    (share, cell, group, missing) => {
      const { headers, rows, totals } = run({ share });
      const [, ab06, , , none, all] = headers;
      expect(rows[0]["column:AB06"]).toBeCloseTo(cell);
      assert(
        typeof ab06.summary === "function" &&
          typeof none.summary === "function" &&
          typeof all.summary === "function",
      );
      expect(ab06.summary(rows.slice(0, 2))).toBeCloseTo(group);
      expect(none.summary(rows.slice(2, 4))).toBeCloseTo(
        share === "row" ? 2 / 7 : missing,
      );
      expect(all.summary(rows)).toBe(100);
      expect(totals["column:AB06"]).toBe(93);
      // Of a total of 0.
      expect(rows[3]["column:v1.2"]).toBe(share === "column" ? null : 0);
    },
  );

  it("ignores a share of an average, and says so", () => {
    const { rows } = run({ summary: "average", share: "row" } as never);
    expect(rows[1]["column:AB06"]).toBe(40);
    expect(warn).toHaveBeenCalledOnce();
  });

  it("counts records without `value`, and numbers with it", () => {
    const data = [
      { bank: "Nord", reason: "AB06", n: 1 },
      { bank: "Nord", reason: "AB06", n: null },
      { bank: "Nord", reason: "AB06", n: "12" },
    ];
    const rows = ["bank"];
    expect(run({ rows, value: undefined }, data).cells).toEqual([
      ["Nord", 3, 3],
    ]);
    expect(warn).not.toHaveBeenCalled();
    expect(run({ rows, summary: "count" }, data).cells).toEqual([
      ["Nord", 1, 1],
    ]);
    expect(warn).toHaveBeenCalledOnce();
  });

  it("puts the columns in `columnOrder` first, and loses none", () => {
    const { names, totals } = run({ columnOrder: ["MS03", "v1.2"] });
    expect(names.slice(1)).toEqual([
      "MS03",
      "v1.2",
      "AB06",
      "constructor",
      "None",
      "All",
    ]);
    expect(totals["column:MS03"]).toBeNull();
  });

  it("writes names with `display`, but not the missing ones", () => {
    const display = (value: string) => value.toUpperCase();
    const { headers, rows, names, groupBy } = run(
      {
        rows: [
          { key: "bank.name", display },
          { key: "month", display },
        ],
        columns: { key: "reason", display },
        emptyText: "–",
      },
      [...records, { bank: { name: "Sur" }, reason: "AB06", n: 1 }],
    );
    expect(names.slice(1, -1)).toEqual(["AB06", "V1.2", "CONSTRUCTOR", "–"]);
    expect(rows.map((row) => groupBy?.(row))).toContain("NORD");
    expect(rows.map((row) => headers[0].display?.(row.month, row))).toEqual([
      "NOV",
      "OCT",
      "NOV",
      "OCT",
      "–",
      "OCT",
    ]);
  });

  it("keeps a field named `id` apart from the id of a row", () => {
    const { headers, rows } = run({ rows: ["id"] }, [
      { id: "a b", reason: "id", n: 1 },
    ]);
    expect(rows[0][headers[0].key]).toBe("a b");
    expect(rows[0].id).toBe("a%20b");
    expect(rows[0]["column:id"]).toBe(1);
  });

  it("takes 100,000 records in one pass", () => {
    const data = Array.from({ length: 100_000 }, (_, i) => ({
      bank: `Bank ${i % 6}`,
      month: i % 24,
      reason: `R${i % 11}`,
      n: 1,
    }));
    const start = performance.now();
    const { totals } = run({ rows: ["bank", "month"] }, data);
    expect(performance.now() - start).toBeLessThan(1000);
    expect(totals["column-total"]).toBe(100_000);
  });
});
