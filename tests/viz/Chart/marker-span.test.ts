// @vitest-environment node
import { placeSpanLabels } from "../../../src/viz/Chart/marker-span.js";

type Scales = Parameters<typeof placeSpanLabels>[0];
const scales = (horizontal = false) =>
  ({ plot: { x0: 0, x1: 600, y0: 0, y1: 200 }, horizontal }) as Scales;
const place = (
  spans: ReadonlyArray<readonly [start: number, end: number, text: string]>,
  horizontal?: boolean,
) => {
  const list = spans.map(([start, end, text]) => ({
    key: {},
    start,
    end,
    text,
  }));
  const places = placeSpanLabels(scales(horizontal), list);
  return list.map(({ key }) => places.get(key));
};

describe("placeSpanLabels", () => {
  test("puts the labels of two near spans on their outer sides", () => {
    expect(
      place([
        [200, 260, "Freeze"],
        [268, 400, "Outage"],
      ]),
    ).toMatchObject([
      { x: 194, anchor: "end" },
      { x: 406, anchor: "start" },
    ]);
  });

  test("keeps a label in its span when others stand on both sides", () => {
    expect(
      place([
        [100, 195, ""],
        [200, 300, "Slow"],
        [305, 400, ""],
      ])[1],
    ).toMatchObject({ x: 206, anchor: "start", text: "Slow" });
  });

  test("keeps clear of a label that already stands there", () => {
    expect(
      place([
        [100, 200, "Freeze"],
        [280, 400, "Release"],
        [0, 40, "Start"],
      ]),
    ).toMatchObject([{ x: 94 }, { x: 274 }, { x: 6, text: "Start" }]);
  });

  test("cuts a label that fits nowhere at the end of the plot, or before the next span", () => {
    const long =
      "A maintenance window with a very long name that fits nowhere, on either side";
    const [alone] = place([[200, 500, long]]);
    expect(alone?.x).toBe(206);
    expect(alone?.text).toMatch(/^A maintenance .*…$/);
    expect((alone?.text.length ?? 0) * 6.5).toBeLessThan(600 - 206);

    const [beside] = place([
      [200, 300, long],
      [310, 400, ""],
    ]);
    expect((beside?.text.length ?? 0) * 6.5).toBeLessThan(310 - 206);
  });

  test("stacks the labels of a chart on its side", () => {
    expect(
      place(
        [
          [60, 80, "Freeze"],
          [84, 120, "Outage"],
        ],
        true,
      ),
    ).toMatchObject([
      { y: 54, anchor: "end" },
      { y: 134, anchor: "end" },
    ]);
  });
});
