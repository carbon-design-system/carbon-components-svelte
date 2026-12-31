import {
  findMatches,
  matchFrom,
  replaceEdit,
} from "../../src/CodeEditor/code-search.js";

const lines = ["let id = ID;", "resume, résumé", "a.b  axb"];
const found = (searchText: string, matchCase = false) =>
  findMatches(lines, searchText, matchCase).map(
    ({ line, column, endColumn }) => [line, column, endColumn],
  );

describe("findMatches", () => {
  it("takes the text as it is, with its accents, spaces and signs", () => {
    expect(found("id")).toEqual([
      [1, 5, 7],
      [1, 10, 12],
    ]);
    expect(found("id", true)).toEqual([[1, 5, 7]]);
    expect(found("resume")).toEqual([[2, 1, 7]]);
    expect(found("RÉSUMÉ")).toEqual([[2, 9, 15]]);
    expect(found("  ")).toEqual([[3, 4, 6]]);
    expect(found("a.b")).toEqual([[3, 1, 4]]);
    expect(found("")).toEqual([]);
  });

  it("keeps the columns after a letter whose lowercase is longer", () => {
    expect(findMatches(["İ id"], "ID", false)).toEqual([
      { line: 1, column: 3, endColumn: 5 },
    ]);
  });
});

describe("matchFrom", () => {
  it("goes on from the place, and around at the end", () => {
    const matches = findMatches(["a a", "a"], "a", false);
    expect(matchFrom(matches, { line: 1, column: 1 })).toBe(0);
    expect(matchFrom(matches, { line: 1, column: 2 })).toBe(1);
    expect(matchFrom(matches, { line: 1, column: 4 })).toBe(2);
    expect(matchFrom(matches, { line: 2, column: 2 })).toBe(0);
    expect(matchFrom([], { line: 1, column: 1 })).toBe(-1);
  });
});

describe("replaceEdit", () => {
  it("makes one edit that keeps the selection on its text", () => {
    const code = ["one two", "two three"];
    const matches = findMatches(code, "two", false);
    // From "wo" of the first match to "three".
    const edit = replaceEdit(code, matches, "2", 5, 12);
    expect(edit).toEqual({
      from: 4,
      to: 11,
      insert: "2\n2",
      start: 5,
      end: 8,
    });
  });
});
