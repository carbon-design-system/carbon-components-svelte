import {
  columnBounds,
  fittedWidth,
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
