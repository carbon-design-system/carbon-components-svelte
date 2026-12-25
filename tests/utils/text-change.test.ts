// @vitest-environment node
import { compareTexts, type TextRun } from "../../src/utils/text-change.js";

/** The runs as one string, with the changed ones in brackets. */
const marked = (runs: TextRun[]) =>
  runs.map(({ text, changed }) => (changed ? `[${text}]` : text)).join("");

describe("compareTexts", () => {
  it.each([
    [
      "marks words whole, with the marks inside them",
      "It starts at 02:00, on worker-1.",
      "It starts at 04:00, on worker-2.",
      "It starts at [02:00], on [worker-1].",
      "It starts at [04:00], on [worker-2].",
    ],
    [
      "marks a word that only got shorter on both sides",
      "Send the report at 04:00 today.",
      "Send the report at 04 today.",
      "Send the report at [04:00] today.",
      "Send the report at [04] today.",
    ],
    [
      "joins changed words with only a space between them",
      "The two small nodes get more memory.",
      "The three large nodes get more memory.",
      "The [two small] nodes get more memory.",
      "The [three large] nodes get more memory.",
    ],
    [
      "marks added words on the new side only",
      "Restart the node.",
      "Restart the node today.",
      "Restart the node.",
      "Restart the node[ today].",
    ],
    ["marks all of a text that is new", "", "Hello there", "", "[Hello there]"],
    [
      "marks nothing when the text was rewritten",
      "Call me tomorrow morning.",
      "Nodes restart every Sunday at midnight.",
      "Call me tomorrow morning.",
      "Nodes restart every Sunday at midnight.",
    ],
  ])("%s", (_name, before, after, markedBefore, markedAfter) => {
    const runs = compareTexts(before, after);
    expect(marked(runs.before)).toBe(markedBefore);
    expect(marked(runs.after)).toBe(markedAfter);
  });
});
