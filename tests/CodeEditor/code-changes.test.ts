import {
  changeFrom,
  changeMarks,
  findChanges,
} from "../../src/CodeEditor/code-changes.js";
import { toLines } from "../../src/CodeEditor/code-text.js";

const compare = (saved: string, text: string) =>
  findChanges(toLines(saved), toLines(text)).map(
    ({ kind, line, endLine }) => `${kind} ${line}-${endLine}`,
  );

describe("findChanges", () => {
  it.each([
    [
      "a line of its own for each kind",
      "a\nb\nc\nd\ne",
      "a\nB\nc\ne\nf",
      ["changed 2-2", "removed 3-3", "added 5-5"],
    ],
    [
      "one change for replaced and added lines together",
      "a\nb\nc",
      "a\nB\nB2\nB3\nc",
      ["changed 2-4"],
    ],
    ["lines removed above line 1", "a\nb", "b", ["removed 0-0"]],
    [
      "one change for runs that can stand together",
      "b\na\nb\nb",
      "a\nb\na",
      ["removed 0-0", "changed 3-3"],
    ],
    ["Windows line endings as equal", "a\r\nb\r\n", "a\nb\n", []],
    ["nothing between two empty texts", "", "", []],
    ["a text that was empty as added", "", "a\nb", ["added 1-2"]],
    ["an emptied text as removed", "a\nb", "", ["removed 0-0"]],
  ])("has %s", (_, saved, text, expected) => {
    expect(compare(saved, text)).toEqual(expected);
  });
});

describe("changeFrom", () => {
  const changes = findChanges(toLines("a\nb\nc\nd"), toLines("b\nC\nC2\nd\ne"));

  it.each([
    [0, 1, 0],
    [1, 1, 1],
    [3, 1, 2],
    [5, 1, 0],
    [5, -1, 1],
    [3, -1, 1],
    [1, -1, 2],
  ] as const)("goes on from line %d by %d", (line, by, expected) => {
    expect(changeFrom(changes, line, by)).toBe(expected);
  });
});

describe("changeMarks", () => {
  it("has only the lines to draw of a long change", () => {
    const { edges, gaps } = changeMarks(
      [
        { kind: "removed", line: 2, endLine: 2 },
        { kind: "added", line: 5, endLine: 9000 },
      ],
      10,
      12,
    );
    expect([...edges]).toEqual([
      [11, "added"],
      [12, "added"],
    ]);
    expect(gaps.size).toBe(0);
  });

  it("has the gap above the first line to draw", () => {
    const { gaps } = changeMarks(
      [{ kind: "removed", line: 10, endLine: 10 }],
      10,
      12,
    );
    expect([...gaps]).toEqual([10]);
  });
});
