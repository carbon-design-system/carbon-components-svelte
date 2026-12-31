// @vitest-environment node
import { toSegments } from "../../src/TextAnnotations/text-marks.js";

describe("toSegments", () => {
  it("has one part for words that more than one mark covers", () => {
    expect(
      toSegments([
        { start: 10, end: 40 },
        { start: 10, end: 20 },
        { start: 15, end: 30 },
      ]),
    ).toEqual([
      { start: 10, end: 30, kind: "shared" },
      { start: 30, end: 40, kind: "open" },
    ]);
  });

  it("cuts the active words out of the others", () => {
    expect(
      toSegments(
        [
          { start: 0, end: 30 },
          { start: 5, end: 12 },
          { start: 10, end: 20 },
        ],
        { start: 10, end: 20 },
      ),
    ).toEqual([
      { start: 0, end: 5, kind: "open" },
      { start: 5, end: 10, kind: "shared" },
      { start: 10, end: 20, kind: "active" },
      { start: 20, end: 30, kind: "open" },
    ]);
  });

  it("marks active words that have no mark otherwise", () => {
    expect(toSegments([{ start: 30, end: 40 }], { start: 5, end: 9 })).toEqual([
      { start: 5, end: 9, kind: "active" },
      { start: 30, end: 40, kind: "open" },
    ]);
  });
});
