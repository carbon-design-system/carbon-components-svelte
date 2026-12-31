// @vitest-environment node
import {
  createTextAnchor,
  findTextAnchor,
} from "../../src/TextAnnotations/text-anchor.js";

const CONTRACT = [
  "1. Term. This agreement begins on March 1 and continues for twelve months.",
  "2. Fees. The buyer shall pay the supplier a monthly fee of 4,200 euros within thirty days of the invoice.",
  "3. Liability. Neither party is liable for indirect loss arising from this agreement.",
  "4. Notice. Either party may end this agreement with sixty days of written notice.",
].join("\n");

const anchorOf = (words: string, text = CONTRACT) => {
  const start = text.indexOf(words);
  return createTextAnchor(text, start, start + words.length);
};

/** The words an anchor stands at now, with its status. */
function find(text: string, anchor: ReturnType<typeof anchorOf>) {
  const { start, end, status } = findTextAnchor(text, anchor);
  return [status, text.slice(start, end)];
}

describe("findTextAnchor", () => {
  it.each([
    ["nothing changed", CONTRACT],
    ["text came in before them", `0. Parties. Both sign.\n${CONTRACT}`],
    ["text before them is gone", CONTRACT.slice(75)],
  ])("finds the words when %s", (_, text) => {
    expect(find(text, anchorOf("indirect loss"))).toEqual([
      "found",
      "indirect loss",
    ]);
  });

  it("tells the same words apart by what stands around them", () => {
    const text = "Pay the fee now. Refund the fee later. Waive the fee.";
    const start = text.indexOf("the fee later");
    const anchor = createTextAnchor(text, start, start + 7);
    // The first "the fee" now stands where the second one was.
    const next = `${" ".repeat(start - 4)}${text}`;

    expect(findTextAnchor(next, anchor).start).toBe(
      next.indexOf("the fee later"),
    );
  });

  it("takes the nearest of the same words without their surroundings", () => {
    const anchor = { range: { start: 22, end: 27 }, quote: "alpha" };
    expect(findTextAnchor("x beta alpha beta alpha", anchor).start).toBe(18);
  });

  it.each([
    [
      "shall pay the supplier a monthly fee",
      "must pay the supplier a monthly charge",
    ],
    ["thirty", "sixty"],
    ["4,200", "3,950.50"],
  ])("finds %j as whole words after they were changed", (before, after) => {
    const text = `0. Parties. Both sign.\n${CONTRACT.replace(before, after)}`;
    expect(find(text, anchorOf(before))).toEqual(["changed", after]);
  });

  it("finds words that were changed together with what stands around them", () => {
    const text = CONTRACT.replace(
      "buyer shall pay the supplier a monthly fee of",
      "customer shall pay the suppliers monthly fees of",
    );
    expect(find(text, anchorOf("the supplier a monthly fee"))).toEqual([
      "changed",
      "the suppliers monthly fees",
    ]);
  });

  it("finds a long passage by its two ends", () => {
    const passage = CONTRACT.slice(0, 260);
    const text = `New.\n${CONTRACT.replace("twelve months", "two years")}`;
    const [status, words] = find(text, createTextAnchor(CONTRACT, 0, 260));
    expect(status).toBe("changed");
    expect(words).toBe(passage.replace("twelve months", "two years"));
  });

  it.each([
    ["their sentence", /3\. Liability[^\n]*\n/],
    ["only they", "Neither party is liable for "],
  ])("says that the words are gone when %s is", (_, removed) => {
    const text = CONTRACT.replace(removed, "");
    expect(find(text, anchorOf("Neither party is liable for "))).toEqual([
      "gone",
      "",
    ]);
  });

  it.each([
    ["taken out", "thirty days ", ""],
    ["taken out with a comma", " within thirty days of the invoice", ""],
  ])("doesn't take a neighbor for words that were %s", (_, before, after) => {
    const text = CONTRACT.replace("sixty", "thirty").replace(before, after);
    expect(find(text, anchorOf("thirty days"))).toEqual(["gone", ""]);
  });

  it("doesn't move to the same words in another section", () => {
    const text = CONTRACT.replace("sixty days", "thirty days");
    const anchor = anchorOf("thirty days", text);
    const section = text.split("\n")[1];

    expect(find(text, anchor)).toEqual(["found", "thirty days"]);
    for (const next of [
      text.replace("thirty days ", ""),
      text.replace(`${section}\n`, ""),
      text.replace(section, "2. Fees. There are none."),
    ])
      expect(find(next, anchor)).toEqual(["gone", ""]);
  });

  it("finds other words in the place, not the same ones elsewhere", () => {
    const text = CONTRACT.replace("sixty days", "thirty days");
    const next = text.replace("thirty", "ninety");
    const { start, status } = findTextAnchor(next, anchorOf("thirty", text));
    expect([status, start]).toEqual(["changed", next.indexOf("ninety")]);
  });

  it.each([
    ["Nobody pays for that.", ["gone", ""]],
    [
      "The buyer pays the supplier a monthly fee of 4,200 euros within sixty days.",
      [
        "changed",
        "The buyer pays the supplier a monthly fee of 4,200 euros within sixty days.",
      ],
    ],
    [
      "A price list is part of this agreement as its first annex.",
      ["gone", ""],
    ],
  ])("reads a sentence in the place of another one: %s", (sentence, found) => {
    const before = CONTRACT.split("\n")[1].slice("2. Fees. ".length);
    expect(find(CONTRACT.replace(before, sentence), anchorOf(before))).toEqual(
      found,
    );
  });

  it("finds words across two paragraphs", () => {
    const words = "arising from this agreement.\n4. Notice. Either party";
    expect(find(`New.\n${CONTRACT}`, anchorOf(words))).toEqual([
      "found",
      words,
    ]);
    expect(
      find(CONTRACT.replace("Either party", "Each party"), anchorOf(words)),
    ).toEqual(["changed", words.replace("Either", "Each")]);
  });
});
