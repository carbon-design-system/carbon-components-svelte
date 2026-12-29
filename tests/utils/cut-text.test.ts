// @vitest-environment node
import { sharedStart } from "../../src/Truncate/shared-start.js";
import { cutText } from "../../src/utils/cut-text.js";
import { toGraphemes } from "../../src/utils/grapheme-count.js";

/** The text cut to `room` letters, with "…" for the dots. */
function cut(text: string, room: number, from?: string | number) {
  let result = "";
  let at = 0;
  for (const [start, end] of cutText(
    text,
    (pieces) => toGraphemes(pieces.join("…")).length <= room,
    from,
  )) {
    result += `${text.slice(at, start)}…`;
    at = end;
  }
  return result + text.slice(at);
}

const months = ["september", "october", "november"].map(
  (month) => `statements-${month}.parquet`,
);

describe("cutText", () => {
  it.each([
    ["logs.txt", 8, undefined, "logs.txt"],
    // The ending and four letters, then as much after the dots as before.
    ["quarterly-forecast-emea.docx", 18, undefined, "quarterl…emea.docx"],
    ["quarterly-forecast-emea.docx", 24, undefined, "quarterly-fo…t-emea.docx"],
    ["quarterly-forecast-emea.docx", 12, undefined, "quarterly-f…"],
    ["statements-september.parquet", 22, 11, "stat…september.parquet"],
    ["statements-september.parquet", 10, 11, "…septembe…"],
    [
      "/var/log/payments/worker-7f9c5d.log",
      24,
      "/",
      "/var/…/worker-7f9c5d.log",
    ],
    ["/var/log/payments/", 14, "/", "/va…/payments/"],
    ["wilhelmina.vandenberg@ibm.com", 16, "@", "wilhelm…@ibm.com"],
    ["wilhelmina.vandenberg@ibm.com", 12, "@", "wilhelmina…"],
  ])("cuts %s to %d letters from %s", (text, room, from, expected) => {
    expect(cut(text, room, from)).toBe(expected);
  });

  it("never makes two neighbors look alike", () => {
    const start = sharedStart(months);
    for (let room = 5; room < 28; room++) {
      const seen = months.map((name) => cut(name, room, start(name)));
      expect(new Set(seen).size).toBe(months.length);
    }
  });

  it("cuts between letters as people see them", () => {
    const text = "e\u0301te\u0301-👩‍👩‍👧-🇫🇷🇩🇪-re\u0301sume\u0301-final.pdf";
    let at = 0;
    const edges = [
      0,
      ...toGraphemes(text).map((letter) => (at += letter.length)),
    ];
    for (let room = 4; room < 26; room++) {
      for (const from of [undefined, 9]) {
        const ranges = cutText(
          text,
          (pieces) => toGraphemes(pieces.join("…")).length <= room,
          from,
        );
        for (const edge of ranges.flat()) expect(edges).toContain(edge);
      }
    }
  });
});

describe("sharedStart", () => {
  it("goes back to the last separator, per group of names", () => {
    const start = sharedStart([
      "report-2026-03.pdf",
      "report-2026-04.pdf",
      "statement1.csv",
      "statement2.csv",
      "notes.md",
    ]);
    expect(start("report-2026-04.pdf")).toBe(12);
    expect(start("statement1.csv")).toBe(9);
    expect(start("notes.md")).toBe(0);
  });
});
