import { pairLines } from "../../src/DiffViewer/pair-lines.js";

/** Each pair as the two lines, with `=` between two versions of one. */
const show = (removed: string[], added: string[]) =>
  pairLines(removed, added).map(
    (pair) =>
      `${removed[pair.removed ?? -1] ?? ""}${pair.alike ? "=" : "|"}${added[pair.added ?? -1] ?? ""}`,
  );

describe("pairLines", () => {
  it("puts a line beside the one it became, below others that are new", () => {
    expect(
      show(["limit = minutes(30)"], ["// slow", "", "limit = minutes(10)"]),
    ).toEqual(["|// slow", "|", "limit = minutes(30)=limit = minutes(10)"]);
  });

  it("puts lines that have nothing in common beside each other in order", () => {
    expect(show(["a", "b"], ["c"])).toEqual(["a|c", "b|"]);
  });

  it("pairs a large change in order", () => {
    const lines = (count: number, value: number) =>
      Array.from({ length: count }, (_, i) => `line${i}: ${value}`);
    const pairs = pairLines(lines(300, 1), lines(301, 2));
    expect(pairs[299]).toEqual({ removed: 299, added: 299, alike: true });
    expect(pairs[300]).toEqual({
      removed: undefined,
      added: 300,
      alike: false,
    });
  });
});
