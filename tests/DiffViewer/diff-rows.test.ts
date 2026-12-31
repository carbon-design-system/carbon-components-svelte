import {
  buildDiff,
  findScope,
  foldRows,
  groupRows,
  placeDetails,
  tokenizeLines,
  toSegments,
} from "carbon-components-svelte/DiffViewer/diff-rows.js";

const lines = (...parts: string[]) => `${parts.join("\n")}\n`;
const numbers = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `line ${from + i}`);

const folded = (rows: ReturnType<typeof foldRows>) =>
  rows.map((row) =>
    "rows" in row
      ? `${row.rows.length} folded`
      : `${row.change ?? ""}${row.text}`,
  );

describe("buildDiff", () => {
  it("numbers both sides, with removed lines above added ones", () => {
    const { rows, added, removed } = buildDiff(
      lines("a", "b", "c"),
      lines("a", "x", "y", "c"),
    );
    expect(
      rows.map((row) => [row.change, row.previousNumber, row.number, row.text]),
    ).toEqual([
      [undefined, 1, 1, "a"],
      ["removed", 2, undefined, "b"],
      ["added", undefined, 2, "x"],
      ["added", undefined, 3, "y"],
      [undefined, 3, 4, "c"],
    ]);
    expect([added, removed]).toEqual([2, 1]);
  });

  it("puts each changed line beside the one it became", () => {
    const { rows, longest } = buildDiff("a: 1\nb", "new\n\na: 2\nb");
    expect(rows.map((row) => [row.text, row.place])).toEqual([
      ["a: 1", 3],
      ["new", 1],
      ["", 2],
      ["a: 2", 3],
      ["b", 1],
    ]);
    expect(longest).toBe(3);
  });

  it("marks them below a line that was added above", () => {
    const { rows } = buildDiff(
      "minSize: 5\nmaxSize: 20",
      "name: ledger\nminSize: 8\nmaxSize: 40",
    );
    expect(rows.map((row) => row.text.slice(...row.words))).toEqual([
      "5",
      "20",
      "name: ledger",
      "8",
      "40",
    ]);
  });

  it("keeps a change whole when an empty line was added inside it", () => {
    const before = `const LIMIT = millis(5000);

const LIFETIME = minutes(30);

connect(LIFETIME);
close();`;
    const after = `const LIMIT = millis(5000);

/** The slowest took 1.9 s. */
const SOCKET = seconds(3);

const LIFETIME = minutes(10);

connect(LIFETIME);
timeout(SOCKET);
close();`;
    const { rows } = buildDiff(before, after);
    expect(
      rows
        .filter((row) => row.change)
        .map((row) => `${row.text}|${row.text.slice(...row.words)}`),
    ).toEqual([
      "const LIFETIME = minutes(30);|30",
      "/** The slowest took 1.9 s. */|/** The slowest took 1.9 s. */",
      "const SOCKET = seconds(3);|const SOCKET = seconds(3);",
      "|",
      "const LIFETIME = minutes(10);|10",
      "timeout(SOCKET);|timeout(SOCKET);",
    ]);
  });

  it("marks the words that differ in a line and its replacement", () => {
    const { rows } = buildDiff("return wait(attempt);", "return wait(1);");
    expect(rows.map((row) => row.text.slice(...row.words))).toEqual([
      "attempt",
      "1",
    ]);
  });

  it.each([
    [
      "other line endings",
      "a\r\nb\r\n",
      "a\nb\n",
      [{ kind: "lineEndings", from: "CRLF", to: "LF" }],
    ],
    [
      "an added final newline",
      "a\nb",
      "a\nb\n",
      [{ kind: "finalNewline", added: true }],
    ],
    [
      "a removed final newline",
      "a\nb\n",
      "a\nb",
      [{ kind: "finalNewline", added: false }],
    ],
    ["a binary file", "PK\0\u0003", "PK\0\u0004", [{ kind: "binary" }]],
    ["equal texts", "a\r\nb", "a\r\nb", []],
  ] as const)("has no changed line for %s", (_, before, after, notes) => {
    const diff = buildDiff(before, after);
    expect(diff.rows.filter((row) => row.change)).toEqual([]);
    expect(diff.notes).toEqual([...notes]);
  });

  it("has no note about the newline of a file that is new or empty", () => {
    expect(buildDiff(undefined, "a\n").notes).toEqual([]);
    expect(buildDiff("a\n", "").notes).toEqual([]);
  });
});

describe("foldRows", () => {
  const before = numbers(1, 20);
  const after = before.with(9, "changed");
  const { rows } = buildDiff(lines(...before), lines(...after));

  it("folds what is further from a change than the context", () => {
    expect(folded(foldRows(rows, 2, []))).toEqual([
      "7 folded",
      "line 8",
      "line 9",
      "removedline 10",
      "addedchanged",
      "line 11",
      "line 12",
      "8 folded",
    ]);
  });

  it("opens a fold, and shows a file without folds", () => {
    const first = foldRows(rows, 2, [[0, 7]]);
    expect(first).toHaveLength(14);
    expect(folded(first).at(-1)).toBe("8 folded");
    expect(foldRows(rows, Number.POSITIVE_INFINITY, [])).toEqual(rows);
  });

  it("doesn't fold a few lines between two changes", () => {
    const next = after.with(17, "changed too");
    const between = buildDiff(lines(...before), lines(...next)).rows;
    expect(folded(foldRows(between, 2, []))).toContain("line 14");
    expect(folded(foldRows(between, 1, []))).toContain("5 folded");
  });

  it("changes nothing around a line with details that already shows", () => {
    const opened: [number, number][] = [];
    expect(foldRows(rows, 2, opened, [7, 9])).toEqual(foldRows(rows, 2, []));
    expect(opened).toEqual([]);
  });
});

it("groupRows gives the details of a change a row of their own in its grid", () => {
  const { rows } = buildDiff("a: 1\nb: 1", "new\na: 2\nb: 2");
  const placed = placeDetails(rows, [
    { side: "old", number: 1 },
    { side: "new", number: 2 },
  ]);
  const [{ parts }] = groupRows(rows, true, placed);
  expect(
    parts.map((part) => {
      if (part.kind === "code") {
        return part.lines.map(({ row, place }) => `${row.text} @${place}`);
      }
      return part.kind === "details" && [part.side, part.place, part.isFirst];
    }),
  ).toEqual([
    ["a: 1 @2"],
    ["old", 3, true],
    ["b: 1 @4", "new @1", "a: 2 @2"],
    ["new", 3, false],
    ["b: 2 @4"],
  ]);
});

it("findScope names what the line is in, from the outside in", () => {
  const { rows } = buildDiff(
    undefined,
    lines(
      "package a;",
      "class Pool {",
      "  int size() {",
      "    return 1;",
      "  }",
      "",
      "  // Opens one more.",
      "  void grow() {",
      "",
      "    size += 1;",
    ),
  );
  expect(findScope(rows, 9)).toBe("class Pool › void grow()");
  expect(findScope(rows, 8)).toBe("class Pool › void grow()");
  expect(findScope(rows, 5)).toBe("class Pool");
  expect(findScope(rows, 0)).toBe("");
});

describe("toSegments", () => {
  const [row] = buildDiff(undefined, "let total = 1").rows;

  it("cuts a token where a changed word starts and ends", () => {
    const tokens = [
      { type: "keyword", text: "let" },
      { type: null, text: " total = " },
      { type: "number", text: "1" },
    ];
    const segments = toSegments({ ...row, words: [4, 9, 12, 13] }, tokens);
    expect(
      segments.map(({ text, type, changed }) => [text, type, changed]),
    ).toEqual([
      ["let", "keyword", false],
      [" ", null, false],
      ["total", null, true],
      [" = ", null, false],
      ["1", "number", true],
    ]);
  });

  it("is the whole line without tokens and changed words", () => {
    expect(toSegments(row, undefined).map(({ text }) => text)).toEqual([
      "let total = 1",
    ]);
  });
});

it("tokenizeLines keeps a token that spans lines on each of them", () => {
  const seen: string[] = [];
  const highlight = (code: string, language: string) => {
    seen.push(code, language);
    return [{ type: "comment", text: code }];
  };
  const tokens = tokenizeLines("/* a\r\nb */", highlight, "ts");
  expect(seen).toEqual(["/* a\nb */", "ts"]);
  expect(tokens).toEqual([
    [{ type: "comment", text: "/* a" }],
    [{ type: "comment", text: "b */" }],
  ]);
});
