import {
  buildDiverging,
  divergingSteps,
} from "../../../src/viz/DivergingBarChart/diverging-geometry.js";

type Row = { bar: string; part: string; count: number };

const options = {
  row: (entry: Row) => entry.bar,
  part: (entry: Row) => entry.part,
  value: (entry: Row) => entry.count,
};
const rows = (counts: Record<string, number[]>, parts: string[]): Row[] =>
  Object.entries(counts).flatMap(([bar, values]) =>
    values.map((count, i) => ({ bar, part: parts[i], count })),
  );

describe("buildDiverging", () => {
  test("puts half of the middle on each side of one line", () => {
    const order = ["No", "Maybe", "Yes"];
    const chart = buildDiverging(
      rows({ A: [40, 20, 40], B: [0, 20, 80] }, order),
      {
        ...options,
        order,
        middle: "Maybe",
      },
    );

    // A reaches 50% to the left, B 90% to the right.
    expect(chart.zero).toBeCloseTo((50 / 140) * 100);
    expect(chart.rows[0].start).toBe(0);
    for (const row of chart.rows) {
      expect(row.start + row.parts[0].pct + row.parts[1].pct / 2).toBeCloseTo(
        chart.zero,
      );
    }
  });

  test("adds up rows of the same part, and leaves out unknown parts and losses", () => {
    const chart = buildDiverging(
      [
        { bar: "A", part: "No", count: 2 },
        { bar: "A", part: "No", count: 3 },
        { bar: "A", part: "Yes", count: 5 },
        { bar: "A", part: "Yes", count: -4 },
        { bar: "A", part: "Other", count: 90 },
      ],
      { ...options, order: ["No", "Yes"] },
    );

    expect(chart.rows[0]).toMatchObject({ left: 0.5, right: 0.5 });
  });
});

describe("divergingSteps", () => {
  test("has the strongest color at both ends, and the center in the middle", () => {
    expect(divergingSteps(["a", "b", "c", "d", "e"], 2, "c")).toEqual([
      3, 6, 9, 12, 15,
    ]);
    expect(divergingSteps(["a", "b"], 1, undefined)).toEqual([5, 13]);
  });
});
