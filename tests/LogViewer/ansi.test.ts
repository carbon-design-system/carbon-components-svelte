import {
  readAnsi,
  styleParts,
} from "carbon-components-svelte/LogViewer/ansi.js";

const ESC = "\u001b";
/** `{31}` stands for the code that starts red. */
const coded = (text: string) => text.replace(/\{([^}]*)\}/g, `${ESC}[$1m`);

/** Each run as its text and its style. */
const runsOf = (text: string) => {
  const { text: plain, runs } = readAnsi(coded(text));
  return runs.map(({ start, end, ...style }) => [
    plain.slice(start, end),
    Object.entries(style)
      .filter(([, value]) => value)
      .map(([key, value]) => (value === true ? key : value))
      .join(" "),
  ]);
};

describe("readAnsi", () => {
  it("reads colors, bold and dim until they end", () => {
    expect(runsOf("a {31}b {1}c{39}d{22}e {2;92}f{}g")).toEqual([
      ["b ", "red"],
      ["c", "red bold"],
      ["d", "bold"],
      ["f", "green dim"],
    ]);
    expect(runsOf("{90}a{37}b{30}c{97}d")).toEqual([["a", "gray"]]);
  });

  it("skips the values of a color it doesn't show", () => {
    expect(runsOf("{38;2;1;2;3}a{48;5;1}b{58;2;31;1;2}c")).toEqual([]);
    expect(runsOf("{38:2::1:2:3}a{4:2}b{48;2;1;1;1;32}c")).toEqual([
      ["c", "green"],
    ]);
    expect(runsOf("{31}a{38;5;208}b")).toEqual([["a", "red"]]);
  });

  it("reads the first 16 colors of 256", () => {
    expect(runsOf("{38;5;1}a{38:5:12;1}b{38;5;8}c")).toEqual([
      ["a", "red"],
      ["b", "blue bold"],
      ["c", "gray bold"],
    ]);
  });

  it.each([
    [
      "a link",
      `see ${ESC}]8;;https://ci.example${ESC}\\run 7${ESC}]8;;\u0007.`,
      "see run 7.",
    ],
    ["the cursor", `${ESC}[2K${ESC}[1;3Hdone${ESC}[?25h${ESC}(B`, "done"],
    ["another m", `${ESC}[>4;2mdone`, "done"],
    ["a cut code", `done${ESC}[3`, "done"],
    ["a title that doesn't end", `${ESC}]0;done`, "0;done"],
  ])("takes out %s", (_, text, plain) => {
    expect(readAnsi(text)).toEqual({ text: plain, runs: [] });
  });
});

describe("styleParts", () => {
  it("splits a line where its color changes, and leaves a mark whole", () => {
    const { runs } = readAnsi(coded("{31}ab{32}cd{}ef"));
    const parts = [
      { start: 0, text: "a", mark: false },
      { start: 1, text: "bc", mark: true },
      { start: 3, text: "def", mark: false },
    ];
    expect(
      styleParts(parts, runs).map(({ start, text, mark, color }) => [
        start,
        text,
        mark ? "mark" : color,
      ]),
    ).toEqual([
      [0, "a", "red"],
      [1, "bc", "mark"],
      [3, "d", "green"],
      [4, "ef", undefined],
    ]);
  });
});
