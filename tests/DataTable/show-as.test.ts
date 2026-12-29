// @vitest-environment node
import {
  showAs,
  type ShowAsColumn,
  type ShowAsMode,
} from "carbon-components-svelte/DataTable/show-as.js";

type Row = { id: string; cost: { nov?: number | null; dec?: number | null } };

const rows: Row[] = [
  { id: "a", cost: { nov: 40, dec: 50 } },
  { id: "b", cost: { nov: 25, dec: 20 } },
  { id: "c", cost: { nov: 10, dec: null } },
  { id: "d", cost: { dec: 20 } },
  { id: "e", cost: { nov: 0, dec: 10 } },
];
const december: ShowAsColumn = { key: "cost.dec", previous: "cost.nov" };
const run = (mode: ShowAsMode, shownRows = rows, all = rows) => {
  const { shown, total } = showAs(shownRows, december, mode, all);
  return { shown: Object.fromEntries(shown), total };
};

describe("showAs", () => {
  it.each([
    ["value", { a: 50, b: 20, d: 20, e: 10 }, 100],
    ["share", { a: 0.5, b: 0.2, d: 0.2, e: 0.1 }, 1],
    // Equal values share a rank, and the next one skips.
    ["rank", { a: 1, b: 2, d: 2, e: 4 }, undefined],
    ["running", { a: 50, b: 70, d: 90, e: 100 }, 100],
  ] as const)(
    "shows a %s, without the rows that have no value",
    (mode, shown, total) => {
      expect(run(mode)).toEqual({ shown, total });
    },
  );

  it("compares only rows with both numbers in the total of a change", () => {
    const { shown, total } = run("change");
    // `null` is new: it has no earlier value.
    expect(shown).toEqual({ a: 0.25, b: -0.2, d: null, e: null });
    expect(total).toBeCloseTo((50 + 20 + 10) / (40 + 25 + 0) - 1);
  });

  it("counts every row in a share and a rank after a search", () => {
    const found = rows.filter((row) => row.id === "b" || row.id === "e");
    expect(run("share", found).shown).toEqual({ b: 0.2, e: 0.1 });
    expect(run("share", found).total).toBeCloseTo(0.3);
    expect(run("rank", found).shown).toEqual({ b: 2, e: 4 });
    expect(run("running", found).shown).toEqual({ b: 20, e: 30 });
  });

  it("gives a rise from a negative number a plus", () => {
    const { shown } = showAs(
      [
        { id: "a", nov: -10, dec: -5 },
        { id: "b", nov: 0, dec: 0 },
      ],
      { key: "dec", previous: "nov" },
      "change",
    );
    expect([...shown]).toEqual([
      ["a", 0.5],
      ["b", 0],
    ]);
  });

  it("has no share of a total of 0, and no total without values", () => {
    const flat = [
      { id: "a", dec: 5 },
      { id: "b", dec: -5 },
    ];
    expect(showAs(flat, { key: "dec" }, "share")).toEqual({
      shown: new Map(),
      total: undefined,
    });
    expect(run("value", [rows[2]]).total).toBeUndefined();
  });
});
