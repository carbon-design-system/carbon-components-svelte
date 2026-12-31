import { createLogView } from "carbon-components-svelte/LogViewer/log-view.js";

const lines = (...texts: string[]) => texts.map((text) => ({ text }));

/** The rows after each update. */
const createLogRows = () => {
  const view = createLogView();
  return (items: Array<{ text: string }>) => view.update(items).rows;
};

describe("createLogView", () => {
  it("has a row for each line of an item", () => {
    const [plain, trace, windows] = lines("a", "b\n  at c\n", "d\r\n\r\ne");
    const rows = createLogRows()([plain, trace, windows]);
    expect(rows.map(({ text, first, last }) => [text, first, last])).toEqual([
      ["a", true, true],
      ["b", true, false],
      ["  at c", false, true],
      ["d", true, false],
      ["", false, false],
      ["e", false, true],
    ]);
    expect(rows[2].item).toBe(trace);
  });

  it("keeps an empty item as one row", () => {
    expect(createLogRows()(lines("", "\n")).map((row) => row.text)).toEqual([
      "",
      "",
    ]);
  });

  it("keeps the rows of items that stay, as new ones come and old ones go", () => {
    const toRows = createLogRows();
    const [a, b, c, d] = lines("a\na2", "b\nb2", "c", "d");
    const before = toRows([a, b, c]);
    const after = toRows([b, c, d]);
    expect(after.map((row) => row.text)).toEqual(["b", "b2", "c", "d"]);
    expect(after.slice(0, 3)).toEqual(before.slice(2));
    expect(after[0]).toBe(before[2]);
    expect(new Set([...before, ...after].map((row) => row.key)).size).toBe(6);
  });

  it("sees an array that was changed in place", () => {
    const toRows = createLogRows();
    const items = lines("a", "b");
    toRows(items);
    items.push({ text: "c" });
    expect(toRows(items).map((row) => row.text)).toEqual(["a", "b", "c"]);
    items[1] = { text: "B" };
    expect(toRows(items).map((row) => row.text)).toEqual(["a", "B", "c"]);
    items.length = 0;
    expect(toRows(items)).toEqual([]);
  });

  it("reads other items anew", () => {
    const toRows = createLogRows();
    const [a, b, c] = lines("a", "b", "c");
    toRows([a, b, c]);
    expect(toRows([a, c]).map((row) => row.text)).toEqual(["a", "c"]);
    expect(toRows([c, a]).map((row) => row.text)).toEqual(["c", "a"]);
    expect(toRows([b]).map((row) => row.text)).toEqual(["b"]);
  });
});
