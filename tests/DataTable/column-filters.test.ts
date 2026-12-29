// @vitest-environment node
import {
  type DataTableFilter,
  matchesFilters,
  relaxFilters,
} from "carbon-components-svelte/DataTable/column-filters.js";

const order = {
  id: "PO-1",
  supplier: "Kestrel Data Centers",
  amount: 20000,
  ordered: "2026-12-18T16:30:00Z",
  shipped: new Date(2026, 11, 18, 16, 30),
  approver: null,
  tags: ["Hardware", "Urgent"],
  contact: { city: "Oslo" },
};

const test = (
  key: string,
  op: DataTableFilter["op"],
  values: DataTableFilter["values"],
  negated?: boolean,
) => matchesFilters(order, [{ key, op, values, negated }]);

describe("matchesFilters", () => {
  it.each([
    ["any of the values", "id", "eq", ["PO-2", "PO-1"]],
    ["a number that is a string in a URL", "amount", "eq", ["20000"]],
    ["text in any case", "supplier", "contains", [" kestrel "]],
    ["both ends of a range", "amount", "between", [20000, 20000]],
    ["a range from a URL by number", "amount", "between", ["9000", "100000"]],
    ["a time on the last day of a range", "ordered", "lte", ["2026-12-18"]],
    ["a Date on the last day of a range", "shipped", "lte", ["2026-12-18"]],
    ["a Date on the day", "shipped", "eq", ["2026-12-18"]],
    ["an empty value", "approver", "eq", [""]],
    ["one item of a list", "tags", "eq", ["Urgent"]],
    ["a nested value", "contact.city", "eq", ["Oslo"]],
    ["everything without values", "id", "eq", []],
    ["everything without a text", "supplier", "contains", [" "]],
    ["a range up from its one value", "amount", "between", [10]],
    ["a range up from a value", "amount", "between", [10, ""]],
    ["everything in a range without ends", "approver", "between", ["", ""]],
  ] as const)("matches %s", (_, key, op, values) => {
    expect(test(key, op, values)).toBe(true);
  });

  it.each([
    ["a part of a value", "supplier", "eq", ["Kestrel"]],
    ["a number out of the range", "amount", "gte", [20001]],
    ["a day after the range", "ordered", "lte", ["2026-12-17"]],
    ["an empty value in a range", "approver", "lte", [5]],
    ["a number below an open range", "amount", "between", [20001, ""]],
  ] as const)("doesn't match %s", (_, key, op, values) => {
    expect(test(key, op, values)).toBe(false);
  });

  describe("in Berlin", () => {
    const zone = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = "Europe/Berlin";
    });
    afterAll(() => {
      process.env.TZ = zone ?? "UTC";
    });

    it.each([
      ["2026-12-18T23:30:00Z", "2026-12-19"],
      ["2026-12-18T20:30:00-05:00", "2026-12-19"],
      [new Date("2026-12-18T23:30:00Z"), "2026-12-19"],
      ["2026-12-18T23:30:00", "2026-12-18"],
      ["2026-12-18", "2026-12-18"],
    ])("counts %s on %s", (at, day) => {
      const days = ["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"];
      expect(
        days.filter((value) =>
          matchesFilters({ at }, [{ key: "at", op: "eq", values: [value] }]),
        ),
      ).toEqual([day]);
    });
  });

  it("reads `null`, as from JSON, as an end without a limit", () => {
    const values = JSON.parse("[10, null]");
    expect(test("amount", "between", values)).toBe(true);
    expect(test("amount", "between", values, true)).toBe(false);
  });

  it("leaves out what a negated filter matches", () => {
    expect(test("tags", "eq", ["Urgent"], true)).toBe(false);
    expect(test("tags", "eq", ["Office"], true)).toBe(true);
  });

  it("asks a header's own `matches`, and needs every filter", () => {
    const headers = [
      {
        key: "contact",
        matches: (value: { city: string }, filter: DataTableFilter) =>
          filter.values.includes(value.city),
      },
    ];
    const city: DataTableFilter = {
      key: "contact",
      op: "eq",
      values: ["Oslo"],
    };
    const id: DataTableFilter = { key: "id", op: "eq", values: ["PO-2"] };
    expect(matchesFilters(order, [city], headers)).toBe(true);
    expect(matchesFilters(order, [city, id], headers)).toBe(false);
  });
});

describe("relaxFilters", () => {
  const headers = [{ key: "day" }, { key: "bank" }, { key: "amount" }];
  const payment = (day: string, bank: string, amount: number) => ({
    day,
    bank,
    amount,
  });
  const day: DataTableFilter = { key: "day", op: "eq", values: ["Sat"] };
  const bank: DataTableFilter = { key: "bank", op: "eq", values: ["Halden"] };
  const amount: DataTableFilter = { key: "amount", op: "gte", values: [100] };
  const filters = [day, bank, amount];

  it("leaves out one filter, the fewest rows first", () => {
    const rows = [
      payment("Sat", "Halden", 5),
      payment("Sat", "Halden", 6),
      payment("Fri", "Halden", 100),
      payment("Fri", "Orsa", 100),
    ];
    expect(relaxFilters(rows, headers, filters)).toEqual([
      { removed: [day], filters: [bank, amount], count: 1 },
      { removed: [amount], filters: [day, bank], count: 2 },
    ]);
  });

  it("leaves out two filters when no single one helps", () => {
    const rows = [
      payment("Fri", "Halden", 5),
      payment("Fri", "Orsa", 5),
      payment("Fri", "Orsa", 100),
    ];
    expect(relaxFilters(rows, headers, filters)).toEqual([
      { removed: [day, amount], filters: [bank], count: 1 },
      { removed: [day, bank], filters: [amount], count: 1 },
    ]);
  });

  it("has no ways out when a row matches, or when all filters are in the way", () => {
    const none = payment("Fri", "Orsa", 5);
    expect(
      relaxFilters([none, payment("Sat", "Halden", 100)], headers, filters),
    ).toEqual([]);
    expect(relaxFilters([none], headers, filters)).toEqual([]);
  });

  it("reads a column with its own `matches` or `getValue`", () => {
    const columns = [
      { key: "day", getValue: (row: { sent: string }) => row.sent },
      {
        key: "bank",
        matches: (value: string, { values }: DataTableFilter) =>
          value.startsWith(String(values[0])),
      },
    ];
    expect(
      relaxFilters([{ sent: "Fri", bank: "Halden AS" }], columns, [day, bank]),
    ).toEqual([{ removed: [day], filters: [bank], count: 1 }]);
  });
});
