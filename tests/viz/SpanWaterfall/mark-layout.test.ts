import {
  isCovered,
  placeMarks,
} from "../../../src/viz/SpanWaterfall/mark-layout.js";

const sides = (marks: { x: number; width: number }[], axis = 400) =>
  placeMarks(marks, axis).map(
    ({ before, row }) => `${before ? "before" : "after"} ${row}`,
  );

describe("placeMarks", () => {
  it("puts a label after its line, and before it when the next line is close", () => {
    expect(
      sides([
        { x: 100, width: 60 },
        { x: 300, width: 60 },
      ]),
    ).toEqual(["after 0", "after 0"]);
    expect(
      sides([
        { x: 280, width: 60 },
        { x: 300, width: 60 },
      ]),
    ).toEqual(["before 0", "after 0"]);
  });

  it("puts a label before its line at the end of the axis", () => {
    expect(sides([{ x: 390, width: 90 }])).toEqual(["before 0"]);
  });

  it("goes down a row between two lines, and under labels it doesn't cross", () => {
    expect(
      sides([
        { x: 180, width: 60 },
        { x: 190, width: 60 },
        { x: 220, width: 60 },
      ]),
    ).toEqual(["before 0", "after 1", "after 0"]);
  });

  it("puts a label that is too long under the line it covers", () => {
    expect(
      sides(
        [
          { x: 80, width: 60 },
          { x: 126, width: 130 },
        ],
        152,
      ),
    ).toEqual(["before 0", "before 1"]);
    expect(
      sides(
        [
          { x: 80, width: 60 },
          { x: 86, width: 105 },
          { x: 126, width: 125 },
        ],
        152,
      ),
    ).toEqual(["before 0", "before 1", "before 2"]);
  });

  it("puts the labels of two marks at one time on both sides", () => {
    expect(
      sides([
        { x: 200, width: 60 },
        { x: 200, width: 60 },
      ]),
    ).toEqual(["before 0", "after 0"]);
  });
});

describe("isCovered", () => {
  it("covers a tick under a line or a label in its row, not under a lower one", () => {
    const [mark] = placeMarks([{ x: 100, width: 60 }], 400);
    expect(isCovered({ from: 90, to: 98 }, [mark])).toBe(true);
    expect(isCovered({ from: 150, to: 180 }, [mark])).toBe(true);
    expect(isCovered({ from: 150, to: 180 }, [{ ...mark, row: 1 }])).toBe(
      false,
    );
    expect(isCovered({ from: 200, to: 230 }, [mark])).toBe(false);
  });
});
