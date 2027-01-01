// @vitest-environment node
import { getRanks } from "../../../src/viz/utils/rank.js";

function item(id: string, value: number) {
  return { id, label: id.toUpperCase(), value };
}

describe("getRanks", () => {
  const browsers = [
    item("edge", 5),
    item("chrome", 64),
    item("firefox", 4),
    item("safari", 19),
    item("opera", 8),
  ];

  test("sorts descending, numbers from 1, and sizes bars against the largest", () => {
    const result = getRanks(browsers);

    expect(result.rows.map((row) => row.item.id)).toEqual([
      "chrome",
      "safari",
      "opera",
      "edge",
      "firefox",
    ]);
    expect(result.rows.map((row) => row.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(result.rows[0].pct).toBe(100);
    expect(result.rows[1].pct).toBeCloseTo(29.6875);
    expect(result.rows[0].share).toBe(0.64);
  });

  test("places each marker on the scale of the bars, which it can set", () => {
    const { rows } = getRanks([
      { ...item("press", 10), marker: 20 },
      { ...item("oven", 5), marker: 0 },
      { ...item("welder", 4), marker: -1 },
      { ...item("packer", 1), marker: null },
    ]);

    expect(rows.map((row) => row.pct)).toEqual([50, 25, 20, 5]);
    expect(rows.map((row) => row.marker)).toEqual([20, 0, null, null]);
    expect(rows.map((row) => row.markerPct)).toEqual([100, 0, 0, 0]);
    expect(rows[0].markerShare).toBe(1);
  });

  test("marks the folded row only when all of its items have a marker", () => {
    const items = [
      { ...item("press", 10), marker: 2 },
      { ...item("oven", 5), marker: 20 },
      { ...item("welder", 4), marker: 10 },
    ];
    const folded = (data: typeof items) =>
      getRanks(data, { top: 1, other: true }).rows[1];

    expect(folded(items)).toMatchObject({ marker: 30, markerPct: 100 });
    expect(
      folded([...items, { ...item("packer", 1), marker: -1 }]),
    ).toMatchObject({ marker: null });
  });

  test("keeps the top rows and drops the rest without other", () => {
    const result = getRanks(browsers, { top: 2 });

    expect(result.rows.map((row) => row.item.id)).toEqual(["chrome", "safari"]);
  });

  test("folds the remainder into an unranked trailing row", () => {
    const result = getRanks(browsers, {
      top: 3,
      other: true,
      otherLabel: "Rest",
    });
    const last = result.rows[3];

    expect(result.rows).toHaveLength(4);
    expect(last.item).toEqual({ id: "other", label: "Rest", value: 9 });
    expect(last.rank).toBeNull();
    expect(last.share).toBe(0.09);
    expect(last.items?.map((i) => i.id)).toEqual(["edge", "firefox"]);
  });

  test("scales against the folded row when it is the largest", () => {
    const result = getRanks(
      [item("a", 10), item("b", 9), item("c", 8), item("d", 7)],
      { top: 1, other: true },
    );

    expect(result.rows[1].pct).toBe(100);
    expect(result.rows[0].pct).toBeCloseTo(41.667, 2);
  });

  test("keeps input order with sort off and does not mutate", () => {
    const frozen = Object.freeze([...browsers]);
    const result = getRanks(frozen, { sort: false });

    expect(result.rows.map((row) => row.item.id)).toEqual(
      browsers.map((b) => b.id),
    );
    expect(() => getRanks(frozen)).not.toThrow();
  });

  test("rounds every row, hidden ones too, to 100 percent in all", () => {
    const thirds = [item("a", 1), item("b", 1), item("c", 1)];

    expect(getRanks(thirds).rows.map((row) => row.rounded)).toEqual([
      34, 33, 33,
    ]);
    expect(
      getRanks(thirds, { top: 1, other: true }).rows.map((row) => row.rounded),
    ).toEqual([33, 67]);
    expect(getRanks(thirds, { top: 1 }).rows.map((row) => row.rounded)).toEqual(
      [33],
    );
  });

  test("counts bad values as zero and survives an empty total", () => {
    const result = getRanks([item("a", -1), item("b", Number.NaN)]);

    expect(result.rows.map((row) => row.pct)).toEqual([0, 0]);
    expect(result.rows.map((row) => row.share)).toEqual([0, 0]);
  });
});
