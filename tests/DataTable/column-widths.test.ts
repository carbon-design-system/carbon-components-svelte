// @vitest-environment node
import {
  columnBounds,
  fittedWidth,
  shareRoom,
} from "carbon-components-svelte/DataTable/column-widths.js";

describe("columnBounds", () => {
  it.each([
    [{}, 64, 1600],
    [{ minWidth: "10px", maxWidth: 240 }, 64, 240],
    [{ minWidth: "6rem", maxWidth: "20rem" }, 120, 400],
    [{ minWidth: "50%", maxWidth: "max-content" }, 64, 1600],
    [{ minWidth: "300px", maxWidth: 200 }, 300, 300],
  ])("reads %j", (header, min, max) => {
    expect(columnBounds(header, 20)).toEqual({ min, max });
  });
});

describe("fittedWidth", () => {
  it.each([
    [{}, 200.2, 201],
    [{}, 900, 480],
    [{ maxWidth: "40rem" }, 900, 800],
    [{ minWidth: "6rem" }, 70, 120],
  ])("fits %j to %d", (header, content, width) => {
    expect(fittedWidth(header, content, 20)).toBe(width);
  });
});

describe("shareRoom", () => {
  it.each([
    [[100, 200], 400, [150, 250]],
    // Whole pixels, with none left over
    [[100, 100, 100], 401, [134, 134, 133]],
    // The third stops at its limit, and the others take the rest.
    [[100, 100, 290], 550, [125, 125, 300]],
    [[100, 200], 250, [100, 200]],
  ])("shares %j in %d", (widths, room, shared) => {
    const columns = widths.map((width) => ({ width, max: 300 }));
    expect(shareRoom(columns, room)).toEqual(shared);
  });

  it("leaves room when every column is at its limit", () => {
    expect(shareRoom([{ width: 90, max: 100 }], 500)).toEqual([100]);
  });
});
