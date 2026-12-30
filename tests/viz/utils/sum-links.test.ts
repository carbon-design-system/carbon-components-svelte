import { linkNames, sumLinks } from "../../../src/viz/utils/sum-links.js";

const read = {
  source: (row: { a: string }) => row.a,
  target: (row: { b: string }) => row.b,
  value: (row: { n: unknown }) => row.n,
};

test("sums the rows of a pair in one direction, and skips what has no amount", () => {
  const rows = [
    { a: "x", b: "y", n: 2 },
    { a: "y", b: "x", n: 1 },
    { a: "x", b: "y", n: "3" },
    { a: "x", b: "z", n: 0 },
    { a: "x", b: "z", n: null },
    { a: "x", b: "z", n: Number.NaN },
  ];
  const links = sumLinks(rows, read);
  expect(links).toEqual([
    { source: "x", target: "y", value: 5, rows: [rows[0], rows[2]] },
    { source: "y", target: "x", value: 1, rows: [rows[1]] },
  ]);
  expect(linkNames(links)).toEqual(["x", "y"]);
});
