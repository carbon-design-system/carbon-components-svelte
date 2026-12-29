import {
  buildRows,
  copyDiffText,
  defaultLinesDescription,
  parseLineRanges,
  splitLines,
  toRuns,
} from "../../src/CodeSnippet/code-lines.js";

describe("parseLineRanges", () => {
  it("reads lines and ranges, and skips what is not one", () => {
    expect([...parseLineRanges("2, 4-6,x,7-", 1, 10)]).toEqual([2, 4, 5, 6]);
  });

  it("drops lines outside the code and reads a backward range", () => {
    expect([...parseLineRanges("3-1,8-99", 2, 9)]).toEqual([2, 3, 8, 9]);
  });

  it("is empty without a list", () => {
    expect(parseLineRanges(undefined, 1, 5).size).toBe(0);
  });
});

describe("toRuns", () => {
  it("joins neighbors into runs", () => {
    expect(toRuns([6, 2, 4, 5, 3, 9])).toEqual([
      [2, 6],
      [9, 9],
    ]);
  });
});

describe("defaultLinesDescription", () => {
  it("says line for one line and lines for more", () => {
    expect(defaultLinesDescription("added", [[3, 3]])).toBe("Line 3 added.");
    expect(
      defaultLinesDescription("highlighted", [
        [2, 2],
        [4, 6],
      ]),
    ).toBe("Lines 2, 4 to 6 highlighted.");
  });
});

describe("splitLines", () => {
  it("keeps each line's break, so the lines join back to the code", () => {
    for (const code of ["a\n\nc", "a\nb\n", "", "\n", "a"]) {
      expect(splitLines(code).join("")).toBe(code);
    }
  });

  it("ends the last line with a trailing break instead of adding one", () => {
    expect(splitLines("a\nb\n")).toEqual(["a\n", "b\n"]);
  });
});

describe("buildRows", () => {
  const options = { diff: false, numbers: true, start: 1, highlight: "" };

  it("highlights and reports lines by their numbers in the file", () => {
    const { rows, runs, digits } = buildRows("a\nb\nc", {
      ...options,
      start: 98,
      highlight: "2,99-200",
    });
    expect(rows.map((row) => row.gutter)).toEqual(["98", "99", "100"]);
    expect(rows.map((row) => row.highlighted)).toEqual([false, true, true]);
    expect(runs.highlighted).toEqual([[99, 100]]);
    expect(digits).toBe(3);
  });

  it("numbers removed lines before the change, and the rest after it", () => {
    const { rows, runs } = buildRows(" a\n-b\n-c\n+d\n e", {
      ...options,
      diff: true,
      start: 20,
      previousStart: 10,
      highlight: "11,21",
    });
    expect(rows.map((row) => [row.text, row.gutter, row.highlighted])).toEqual([
      ["a", "20  ", false],
      ["b", "11 -", false],
      ["c", "12 -", false],
      ["d", "21 +", true],
      ["e", "22  ", false],
    ]);
    expect(runs).toEqual({
      highlighted: [[21, 21]],
      added: [[21, 21]],
      removed: [[11, 12]],
    });
  });

  it("marks the words that differ between a removed line and its pair", () => {
    const { rows } = buildRows("-let total = 1;\n+let count = 1;\n+more();", {
      ...options,
      diff: true,
    });
    expect(
      rows.map((row) =>
        row.segments?.filter((part) => part.changed).map((part) => part.text),
      ),
    ).toEqual([["total"], ["count"], undefined]);
    for (const row of rows.slice(0, 2)) {
      expect(row.segments?.map((part) => part.text).join("")).toBe(row.text);
    }
  });
});

describe("copyDiffText", () => {
  const diff = " a\n-b\n+c\n d\n";

  it("copies a diff as written", () => {
    expect(copyDiffText(diff, "diff")).toBe(diff);
  });

  it("copies the result: no removed lines, no marker column", () => {
    expect(copyDiffText(diff, "result")).toBe("a\nc\nd\n");
  });

  it("does not end the result on a break the code did not", () => {
    expect(copyDiffText(" a\n-b", "result")).toBe("a");
  });
});
