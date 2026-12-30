import {
  resolveTiles,
  stepInColumn,
  TILE_LAYOUTS,
} from "../../../src/viz/utils/tile-grid.js";

describe("resolveTiles", () => {
  test.each([
    ["us-states", 51, 8, 11],
    ["europe", 31, 6, 8],
  ] as const)(
    "%s has each region once, in a cell of its own",
    (name, count, rows, columns) => {
      const grid = resolveTiles(name);
      expect([grid.rows, grid.columns]).toEqual([rows, columns]);
      const { tiles } = grid;
      expect(new Set(tiles.map(({ id }) => id)).size).toBe(count);
      expect(
        new Set(tiles.map((tile) => `${tile.row}/${tile.column}`)).size,
      ).toBe(count);
    },
  );

  test("sorts tiles of your own as they are read", () => {
    const own = [
      { id: "b", label: "B", row: 1, column: 2 },
      { id: "a", label: "A", row: 0, column: 0 },
    ];
    const { tiles, rows, columns } = resolveTiles(own);
    expect(tiles.map(({ id }) => id)).toEqual(["a", "b"]);
    expect([rows, columns]).toEqual([2, 3]);
    expect(own[0].id).toBe("b");
  });
});

describe("stepInColumn", () => {
  const { tiles } = resolveTiles(TILE_LAYOUTS["us-states"]);
  const step = (id: string, by: 1 | -1) =>
    tiles[
      stepInColumn(
        tiles,
        tiles.findIndex((tile) => tile.id === id),
        by,
      )
    ].id;

  test("goes over a gap in the column, and stays at its end", () => {
    expect(step("CO", 1)).toBe("NM");
    expect(step("AK", 1)).toBe("WA");
    expect(step("HI", -1)).toBe("CA");
    expect(step("HI", 1)).toBe("HI");
    expect(step("AK", -1)).toBe("AK");
  });
});
