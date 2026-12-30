import { mergeEvents } from "../../../src/viz/EventTimeline/event-marks.js";

const events = (...places: number[]) => places.map((x) => ({ x, item: x }));
const widthOf = (count: number) => (count === 1 ? 12 : 20);

describe("mergeEvents", () => {
  it("makes one mark of those that would touch, in their middle", () => {
    expect(mergeEvents(events(0, 14, 40, 46), widthOf)).toEqual([
      { x: 0, items: [0] },
      { x: 14, items: [14] },
      { x: 43, items: [40, 46] },
    ]);
  });

  it("takes in the mark before when the wider one reaches it", () => {
    // 20 and 34 stand apart, but the mark for 34 and 38 is wider.
    expect(mergeEvents(events(20, 34, 38), widthOf)).toEqual([
      { x: 29, items: [20, 34, 38] },
    ]);
  });

  it("leaves no two marks that touch, however many events", () => {
    const marks = mergeEvents(
      events(...Array.from({ length: 900 }, (_, i) => (i * 640) / 900)),
      widthOf,
    );
    expect(marks.length).toBeGreaterThan(5);
    expect(marks.flatMap(({ items }) => items)).toHaveLength(900);
    for (const [i, { x, items }] of marks.slice(1).entries())
      expect(x - marks[i].x).toBeGreaterThanOrEqual(
        (widthOf(items.length) + widthOf(marks[i].items.length)) / 2 + 2,
      );
  });
});
