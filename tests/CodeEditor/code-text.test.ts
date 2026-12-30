import {
  type CodeEdit,
  columnsOf,
  indentEdit,
  newLineEdit,
  offsetAt,
  positionAt,
  toLines,
} from "carbon-components-svelte/CodeEditor/code-text.js";

const spaces = { indent: "spaces", tabSize: 2 } as const;
const tabs = { indent: "tabs", tabSize: 4 } as const;

/** The text after an edit, with its selection in `[` and `]`. */
const apply = (text: string, edit: CodeEdit | null) => {
  if (!edit) return null;
  const { from, to, insert, start, end } = edit;
  const next = text.slice(0, from) + insert + text.slice(to);
  return `${next.slice(0, start)}[${next.slice(start, end)}]${next.slice(end)}`;
};

describe("places in the code", () => {
  const text = "ab\n\ncde";

  it.each([
    [0, 1, 1],
    [2, 1, 3],
    [3, 2, 1],
    [4, 3, 1],
    [7, 3, 4],
  ])("offset %i is line %i, column %i", (offset, line, column) => {
    expect(positionAt(text, offset)).toEqual({ line, column });
    expect(offsetAt(toLines(text), line, column)).toBe(offset);
  });

  it("takes the nearest place when there is none", () => {
    const lines = toLines(text);
    expect(offsetAt(lines, 1, 99)).toBe(2);
    expect(offsetAt(lines, 99, 1)).toBe(4);
    expect(offsetAt(lines, 0, 0)).toBe(0);
  });

  it("has the line breaks of a textarea", () => {
    expect(toLines("a\r\nb\rc\nd")).toEqual(["a", "b", "c", "d"]);
  });

  it("counts a tab to its next stop, and wide characters twice", () => {
    expect(columnsOf("ab\tc", 4)).toBe(5);
    expect(columnsOf("日本", 4)).toBe(4);
  });
});

describe("indentEdit", () => {
  it.each([
    ["a", 1, 1, spaces, "a []"],
    ["a", 1, 1, tabs, "a\t[]"],
    ["foo bar", 0, 3, spaces, "  [] bar"],
    ["a\n\nb\nc", 0, 4, spaces, "[  a\n\n  b]\nc"],
    ["a\nb\nc", 0, 4, spaces, "[  a\n  b\n]c"],
    ["xa\nb", 1, 4, spaces, "  x[a\n  b]"],
  ])("indents %j from %i to %i", (text, start, end, options, result) => {
    expect(apply(text, indentEdit(text, start, end, options))).toBe(result);
  });

  it.each([
    ["    foo", 6, 6, "  fo[]o"],
    ["\tfoo", 1, 1, "[]foo"],
    ["  foo", 1, 1, "[]foo"],
    [" x\n   y", 0, 7, "[x\n y]"],
    ["foo", 1, 1, null],
  ])("outdents %j from %i to %i", (text, start, end, result) => {
    expect(apply(text, indentEdit(text, start, end, spaces, true))).toBe(
      result,
    );
  });
});

describe("newLineEdit", () => {
  it.each([
    ["  foo", 5, 5, spaces, "  foo\n  []"],
    ["  foo", 1, 1, spaces, " \n [] foo"],
    ["if (x) {", 8, 8, spaces, "if (x) {\n  []"],
    ["  fn({})", 6, 6, spaces, "  fn({\n    []\n  })"],
    ["\tab cd", 3, 4, tabs, "\tab\n\t[]cd"],
  ])("breaks %j from %i to %i", (text, start, end, options, result) => {
    expect(apply(text, newLineEdit(text, start, end, options))).toBe(result);
  });
});
