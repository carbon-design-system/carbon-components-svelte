import { mergeTexts } from "carbon-components-svelte/MergeView/merge-texts";

/** "a b" is a text of two lines. */
const text = (lines: string) =>
  lines === "" ? "" : `${lines.replaceAll(" ", "\n")}\n`;

const merge = (base: string, current: string, incoming: string) => {
  const merged = mergeTexts(text(base), text(current), text(incoming));
  return {
    result: merged.result.trimEnd().replaceAll("\n", " "),
    conflicts: merged.conflicts.map(({ line, base, current, incoming }) =>
      [line, base.join(" "), current.join(" "), incoming.join(" ")].join("|"),
    ),
  };
};

describe("mergeTexts", () => {
  // The same as git 2.54.0 answers to
  // `git merge-file -p --diff-algorithm=minimal current base incoming`.
  it.each([
    ["changes apart", "a b c", "A b c", "a b C", "A b C"],
    ["the same change", "a b c", "a X c", "a X c", "a X c"],
    ["an addition to the same one", "a b", "a n b", "a n b m", "a n b m"],
    ["both ends", "a b", "0 a b", "a b c", "0 a b c"],
    [
      "lines that repeat",
      "f } g }",
      "f } h } g }",
      "f } g } i }",
      "f } h } g } i }",
    ],
    ["all removed by one", "a b", "", "a b", ""],
  ])("takes %s as git does", (_, base, current, incoming, result) => {
    expect(merge(base, current, incoming)).toEqual({ result, conflicts: [] });
  });

  it.each([
    ["the same line", "a b c", "a X c", "a Y c", "2|b|X|Y"],
    ["lines that touch", "a b c", "A b c", "a B c", "1|a b|A b|a B"],
    ["lines one removed", "a b c d", "a b d", "a b C d", "3|c||C"],
    ["a new line in one place", "a b", "a x b", "a y b", "2||x|y"],
    ["two new files", "", "x", "y", "1||x|y"],
    ["an end that one cut off", "a b c", "a", "a b C", "2|b c||b C"],
  ])("leaves %s open, as git does", (_, base, current, incoming, conflict) => {
    expect(merge(base, current, incoming)).toEqual({
      result: base,
      conflicts: [conflict],
    });
  });

  it("counts the lines of a conflict in the result", () => {
    const { conflicts } = merge("a b c d e", "0 1 a b X d e", "a b Y d e");
    expect(conflicts).toEqual(["5|c|X|Y"]);
  });

  // git takes each of these for a changed line.
  it("keeps the line endings of `current`", () => {
    expect(mergeTexts("a\nb\nc\n", "A\r\nb\r\nc\r\n", "a\nb\nC\n")).toEqual({
      result: "A\r\nb\r\nC\r\n",
      conflicts: [],
    });
    // Each line its own, and a new one the more common ending.
    expect(
      mergeTexts("a\nb\nc\n", "a\r\nb\nc\r\n", "a\nn\nb\nc\n").result,
    ).toBe("a\r\nn\r\nb\nc\r\n");
  });

  it.each([
    ["one that `current` removed", "a\nb\n", "a\nb", "A\nb\n", "A\nb"],
    ["one that `incoming` removed", "a\nb\n", "a\nB\n", "a\nb", "a\nB"],
    ["one that `incoming` added", "a\nb", "A\nb", "a\nb\n", "A\nb\n"],
    ["one of a line that moved up", "a\nb", "a\nb", "a\nb\nc\n", "a\nb\nc\n"],
    ["none without lines", "a\n", "", "a\n", ""],
  ])("merges the last line break: %s", (_, base, current, incoming, result) => {
    expect(mergeTexts(base, current, incoming)).toEqual({
      result,
      conflicts: [],
    });
  });
});
