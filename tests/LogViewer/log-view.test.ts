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

  it("takes a color on to the next lines of an item, not to the next item", () => {
    const rows = createLogRows()(
      lines("a \u001b[31mb\r\n\r\nc\u001b[1md\u001b[22m\n", "e"),
    );
    expect(
      rows.map(({ text, runs }) => [
        text,
        ...runs.map(({ start, end, color, bold }) => [start, end, color, bold]),
      ]),
    ).toEqual([
      ["a b", [2, 3, "red", undefined]],
      [""],
      ["cd", [0, 1, "red", undefined], [1, 2, "red", true]],
      ["e"],
    ]);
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

  it("counts the levels that the filter lets through, as items come and go", () => {
    const view = createLogView<{ text: string; level: string }>();
    const error = (text: string) => ({ text, level: "error" });
    const [a, b, c, d, e] = ["x", "a", "x", "b", "x"].map(error);
    const filter = ({ text }: { text: string }) => text === "x";
    const errors = (items: (typeof a)[]) =>
      view.update(items, { filter }).levelCounts.error;
    expect(errors([a, b, c])).toBe(2);
    expect(errors([b, c, d, e])).toBe(2);
    expect(errors([c, d, e])).toBe(2);
    expect(errors([d, e])).toBe(1);
  });

  it("keeps what shows when another function lets the same through", () => {
    const view = createLogView();
    const items = lines("a", "b", "c");
    const without = (text: string) =>
      view.update(items, { filter: (item) => item.text !== text });
    const { rows } = without("b");
    expect(without("b").rows).toBe(rows);
    expect(without("b").refiltered).toBe(false);
    expect(without("c").rows.map((row) => row.text)).toEqual(["a", "b"]);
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
