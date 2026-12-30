import {
  opensAt,
  placeAt,
  rankHints,
} from "carbon-components-svelte/CodeHint/code-hints.js";

describe("placeAt", () => {
  it("reads the word up to the caret and what is before it", () => {
    const code = "a\n  pool.que()";
    expect(placeAt(code, 12)).toEqual({
      code,
      before: "  pool.",
      word: "que",
      line: 2,
      column: 8,
      start: 9,
      end: 12,
    });
  });

  it("has an empty word after a space, and at the start of a line", () => {
    expect(placeAt("a = ", 4)).toMatchObject({ word: "", before: "a = " });
    expect(placeAt("a\n", 2)).toMatchObject({ before: "", line: 2, column: 1 });
  });
});

describe("opensAt", () => {
  it.each([
    ["a", true],
    ["größe", true],
    ["pool.", true],
    ["pool ", false],
    ["", false],
    ["30", false],
  ])("after %j: %p", (code, expected) => {
    expect(opensAt(placeAt(code, code.length), ".")).toBe(expected);
  });

  it("stays closed inside a word", () => {
    expect(opensAt(placeAt("pool", 2), ".")).toBe(false);
  });
});

describe("rankHints", () => {
  const names = (groups: ReturnType<typeof rankHints>) =>
    groups.map(({ heading, rows }) => [
      heading,
      ...rows.map(({ item, index }) => `${index} ${item.text}`),
    ]);

  it("puts the best first in each group, and its group first", () => {
    const items = [
      { text: "idleCount", group: "Used" },
      { text: "waiting", group: "Other" },
      { text: "end", group: "Other" },
      { text: "ended", group: "Other" },
      { text: "entries", group: "More" },
    ];
    expect(names(rankHints(items, "en"))).toEqual([
      ["Other", "0 end", "1 ended"],
      ["More", "2 entries"],
      ["Used", "3 idleCount"],
    ]);
    expect(names(rankHints(items, "")).map(([heading]) => heading)).toEqual([
      "Used",
      "Other",
      "More",
    ]);
  });

  it("puts what stands under the same type in one group", () => {
    const items = [
      { text: "limit", group: { code: "number" } },
      { text: "region" },
      { text: "size", group: { code: "number" } },
    ];
    expect(names(rankHints(items, ""))).toEqual([
      ["number", "0 limit", "1 size"],
      ["", "2 region"],
    ]);
  });

  it("keeps the order of the items until something is typed", () => {
    const items = [{ text: "b" }, { text: "a" }];
    expect(names(rankHints(items, ""))).toEqual([["", "0 b", "1 a"]]);
  });

  it("is empty when the only one is written", () => {
    expect(rankHints([{ text: "end" }], "end")).toEqual([]);
    expect(
      rankHints([{ text: "end", insertText: "end()" }], "end"),
    ).toHaveLength(1);
  });

  it("stops at 100 rows", () => {
    const items = Array.from({ length: 90 }, (_, i) => [
      { text: `a${i}`, group: "A" },
      { text: `b${i}`, group: "B" },
      { text: `c${i}`, group: "C" },
    ]).flat();
    expect(rankHints(items, "").map(({ rows }) => rows.length)).toEqual([
      90, 10,
    ]);
  });
});
