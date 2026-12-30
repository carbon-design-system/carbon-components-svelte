import { combineSets } from "../../../src/viz/UpSetPlot/upset.js";

const sets = [{ id: "a" }, { id: "b" }, { id: "c" }];
const rows = (...members: string[]) =>
  members.map((ids) => ({ ids: ids.split("") }));
const combine = (
  data: Array<{ ids: string[] }>,
  options: { sort?: "size" | "degree"; top?: number } = {},
) =>
  combineSets(data, {
    sets,
    membership: (row) => row.ids,
    sort: "size",
    top: 12,
    ...options,
  });

describe("combineSets", () => {
  test("counts a row once, for all of its sets together", () => {
    const plot = combine(rows("a", "ba", "ab", "abc", "cc"));

    expect(plot.entries.map(({ key, size }) => [key, size])).toEqual([
      ["a+b", 2],
      ["a", 1],
      ["c", 1],
      ["a+b+c", 1],
    ]);
    expect(plot.totals).toEqual([4, 3, 2]);
  });

  test("leaves out rows without a set, and unknown sets", () => {
    const plot = combine([...rows("a", "ax", "x"), { ids: [] }]);

    expect(plot.entries).toHaveLength(1);
    expect(plot.entries[0]).toMatchObject({ key: "a", size: 2, share: 1 });
  });

  test("sorts by size or by the number of sets, then in the order of the sets", () => {
    const data = rows("abc", "abc", "c", "b", "a", "bc", "ab");

    expect(combine(data).entries.map(({ key }) => key)).toEqual([
      "a+b+c",
      "a",
      "b",
      "c",
      "a+b",
      "b+c",
    ]);
    expect(
      combine(data, { sort: "degree" }).entries.map(({ key }) => key),
    ).toEqual(["a", "b", "c", "a+b", "b+c", "a+b+c"]);
  });

  test("puts what `top` leaves out in one entry, which has no part in the scale", () => {
    const plot = combine(rows("a", "a", "b", "c", "ab", "bc", "abc"), {
      top: 2,
    });

    expect(plot.entries.map(({ key, pct }) => [key, pct])).toEqual([
      ["a", 100],
      ["b", 50],
    ]);
    expect(plot.others).toEqual({ count: 4, size: 4, share: 4 / 7 });
  });
});
