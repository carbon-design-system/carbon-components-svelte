import {
  groupByColumn,
  moveItem,
} from "carbon-components-svelte/Board/board-items";

const items = ["a:one", "x:two", "b:one", "y:two", "c:one"].map((entry) => {
  const [id, column] = entry.split(":");
  return { id, column };
});
const print = (list: ReadonlyArray<{ id: string; column: string }>) =>
  list.map(({ id, column }) => `${id}:${column}`).join(" ");

describe("groupByColumn", () => {
  test("keeps the order, and leaves out items of other columns", () => {
    const lists = groupByColumn(items, [{ id: "two" }, { id: "three" }]);
    expect([...lists.keys()]).toEqual(["two", "three"]);
    expect(print(lists.get("two") ?? [])).toBe("x:two y:two");
    expect(lists.get("three")).toEqual([]);
  });
});

describe("moveItem", () => {
  test.each([
    ["up in its column", "c", "one", 0, "c:one a:one x:two b:one y:two"],
    ["down in its column", "a", "one", 1, "x:two b:one y:two a:one c:one"],
    ["to the end", "a", "one", 9, "x:two b:one y:two c:one a:one"],
    ["between two cards", "a", "two", 1, "x:two b:one a:two y:two c:one"],
    ["after the last card", "a", "two", 9, "x:two b:one y:two a:two c:one"],
    ["to an empty column", "a", "three", 0, "x:two b:one y:two c:one a:three"],
  ])("%s", (_, id, column, index, expected) => {
    expect(print(moveItem(items, id, column, index)?.items ?? [])).toBe(
      expected,
    );
  });

  test("the index is the place the card has afterwards", () => {
    expect(moveItem(items, "a", "two", 9)?.index).toBe(2);
    expect(moveItem(items, "c", "one", -1)?.index).toBe(0);
  });

  test("is null when nothing would change", () => {
    expect(moveItem(items, "b", "one", 1)).toBeNull();
    expect(moveItem(items, "c", "one", 9)).toBeNull();
    expect(moveItem(items, "missing", "one", 0)).toBeNull();
  });
});
