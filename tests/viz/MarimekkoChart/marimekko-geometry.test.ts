import { buildMarimekko } from "../../../src/viz/MarimekkoChart/marimekko-geometry.js";

type Row = { site: string; kind: string; share: number | null; size?: number };

const rows: Row[] = [
  { site: "Turin", kind: "Parts", share: 30 },
  { site: "Turin", kind: "Material", share: 50, size: 1 },
  { site: "Turin", kind: "Material", share: 20 },
  { site: "Ghent", kind: "Material", share: 40, size: 3 },
  { site: "Ghent", kind: "Parts", share: null },
  { site: "Ghent", kind: "Freight", share: -5 },
];
const options = {
  x: (row: Row) => row.site,
  y: (row: Row) => row.share,
  series: (row: Row) => row.kind,
  keys: ["Material", "Parts", "Freight"],
  sort: "none",
  width: 404,
  height: 102,
} as const;

describe("buildMarimekko", () => {
  test("sums the blocks, in the order of the keys, a line apart", () => {
    const { columns } = buildMarimekko(rows, options);
    const [turin, ghent] = columns;
    expect(turin.cells).toMatchObject([
      { id: "Turin/Material", value: 70, share: 0.7, y0: 0, height: 70 },
      { id: "Turin/Parts", value: 30, share: 0.3, y0: 72, height: 30 },
    ]);
    expect(turin.cells[0].rows).toHaveLength(2);
    expect(ghent.cells.map((cell) => cell.series)).toEqual(["Material"]);
    expect(ghent.cells[0].height).toBe(102);
  });

  test("is as wide as its size, or the sum of its values", () => {
    const sized = buildMarimekko(rows, {
      ...options,
      xValue: (row: Row) => row.size,
    });
    expect(sized.columns).toMatchObject([
      { key: "Turin", share: 0.25, x: 0, width: 100 },
      { key: "Ghent", share: 0.75, x: 104, width: 300 },
    ]);
    const summed = buildMarimekko(rows, options);
    expect(summed.total).toBe(140);
    expect(summed.columns[0].share).toBeCloseTo(100 / 140);
  });

  test("sorts the widest first, and leaves out a column without a size", () => {
    const { columns } = buildMarimekko(
      [...rows, { site: "Porto", kind: "Parts", share: 9, size: 0 }],
      { ...options, sort: "value", xValue: (row: Row) => row.size },
    );
    expect(columns.map((column) => column.key)).toEqual(["Ghent", "Turin"]);
  });
});
