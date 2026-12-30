import { buildTreemap } from "../../../src/viz/TreemapChart/treemap-geometry.js";

type Row = { team: string | null; service: string; cost: number };

const rows: Row[] = [
  { team: "Platform", service: "compute", cost: 40 },
  { team: "Platform", service: "storage", cost: 20 },
  { team: "Data", service: "warehouse", cost: 30 },
  { team: "Data", service: "warehouse", cost: 5 },
  { team: "Web", service: "cdn", cost: 5 },
  { team: "Web", service: "free", cost: 0 },
];
const options = {
  value: (row: Row) => row.cost,
  label: (row: Row) => row.service,
  width: 1000,
  height: 500,
};
const group = (row: Row) => row.team;

describe("buildTreemap", () => {
  test("sums rows of one name, and leaves out what has no area", () => {
    const map = buildTreemap(rows, { ...options, group });
    expect(map.total).toBe(100);
    expect(map.blocks.map((block) => [block.id, block.share])).toEqual([
      ["Platform/compute", 0.4],
      ["Platform/storage", 0.2],
      ["Data/warehouse", 0.35],
      ["Web/cdn", 0.05],
    ]);
    expect(map.blocks[2].rows).toHaveLength(2);
  });

  test("fills the box to its edges, with a wider gap between groups", () => {
    const { blocks } = buildTreemap(rows, { ...options, group });
    expect(Math.min(...blocks.map((block) => block.x))).toBe(0);
    expect(Math.min(...blocks.map((block) => block.y))).toBe(0);
    expect(Math.max(...blocks.map((b) => b.x + b.width))).toBeCloseTo(1000);
    expect(Math.max(...blocks.map((b) => b.y + b.height))).toBeCloseTo(500);

    const [compute, storage, warehouse] = blocks;
    expect(storage.x - (compute.x + compute.width)).toBeCloseTo(2);
    expect(warehouse.x - (storage.x + storage.width)).toBeCloseTo(6);
  });

  test("sorts all blocks together without groups, a line apart", () => {
    const { blocks } = buildTreemap(rows, options);
    expect(blocks.map((block) => block.id)).toEqual([
      "compute",
      "warehouse",
      "storage",
      "cdn",
    ]);
    expect(blocks.every((block) => block.group === null)).toBe(true);
    expect(blocks[1].x - (blocks[0].x + blocks[0].width)).toBeCloseTo(2);
  });

  test("keeps a row without a group out of the named ones", () => {
    const { blocks } = buildTreemap(
      [{ team: null, service: "other", cost: 1 }, ...rows],
      { ...options, group },
    );
    expect(blocks.find((block) => block.label === "other")).toMatchObject({
      id: "other",
      group: null,
    });
  });
});
