// @vitest-environment node
import { buildStateTimeline } from "../../../src/viz/StateTimeline/state-timeline-geometry.js";

type Row = [row: string, state: string, start: number, end: number];

const build = (
  rows: Row[],
  options: Partial<Parameters<typeof buildStateTimeline<Row>>[1]> = {},
) =>
  buildStateTimeline(rows, {
    row: ([row]) => row,
    state: ([, state]) => state,
    start: ([, , start]) => start,
    end: ([, , , end]) => end,
    ...options,
  });

describe("buildStateTimeline", () => {
  test("cuts a span at the end of the axis and keeps its own times", () => {
    const { rows } = build(
      [
        ["a", "on", 0, 50],
        ["a", "off", 50, 60],
      ],
      { domain: [25, 75] },
    );
    expect(rows[0].spans).toEqual([
      expect.objectContaining({ from: 0, to: 50, start: 0, width: 50 }),
      expect.objectContaining({ from: 50, to: 60, start: 50, width: 20 }),
    ]);
  });

  test("keeps the row of a name whose spans are all outside", () => {
    const { rows } = build(
      [
        ["a", "on", 0, 10],
        ["b", "on", 20, 30],
      ],
      { domain: [20, 30] },
    );
    expect(rows.map(({ key, spans }) => [key, spans.length])).toEqual([
      ["a", 0],
      ["b", 1],
    ]);
  });

  test("keeps an event, which has no width, up to both ends of the axis", () => {
    const { rows } = build([
      ["a", "alarm", 0, 0],
      ["a", "alarm", 100, 100],
    ]);
    expect(rows[0].spans.map(({ start, width }) => [start, width])).toEqual([
      [0, 0],
      [100, 0],
    ]);
  });

  test("lists the ordered states that come up, then the others", () => {
    const { states } = build(
      [
        ["a", "new", 0, 1],
        ["a", "stopped", 1, 2],
        ["a", "running", 2, 3],
      ],
      { order: ["running", "waiting", "stopped"] },
    );
    expect(states).toEqual(["running", "stopped", "new"]);
  });

  test("leaves out a span that ends before it starts or has no end", () => {
    const { rows, states, domain } = build([
      ["a", "on", 5, 9],
      ["b", "off", 9, 5],
      ["c", "lost", 1, Number.NaN],
    ]);
    expect(rows).toHaveLength(1);
    expect(states).toEqual(["on"]);
    expect(domain).toEqual([5, 9]);
  });
});
