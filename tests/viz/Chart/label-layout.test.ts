// @vitest-environment node
import {
  labelWidth,
  placeLabels,
  placeMarkerLabels,
} from "../../../src/viz/Chart/label-layout.js";

describe("placeLabels", () => {
  it("keeps the higher priority of two colliding labels, nudges when it can, and stays in bounds", () => {
    const placed = placeLabels(
      [
        { key: "a", x: 0, y: 0, width: 40, height: 16, priority: 1 },
        {
          key: "b",
          x: 10,
          y: 4,
          width: 40,
          height: 16,
          alternatives: [{ x: 10, y: 24 }],
        },
        { key: "c", x: 12, y: 2, width: 40, height: 16 },
        { key: "d", x: 70, y: 90, width: 40, height: 16 },
      ],
      { bounds: { x0: 0, x1: 200, y0: 0, y1: 100 } },
    );
    expect(placed.map((p) => `${p.key}${p.moved ? "*" : ""}`)).toEqual(
      ["a", "b*", "c"].slice(0, 2),
    );
    // `d` would hang below the plot; `c` had nowhere else to go.
    expect(placed.find((p) => p.key === "d")).toBeUndefined();
    expect(placed.find((p) => p.key === "b")?.y).toBe(24);
  });

  it("estimates a label's width from its glyphs", () => {
    expect(labelWidth("")).toBe(4);
    expect(labelWidth("$1,234")).toBeGreaterThan(labelWidth("$12"));
  });
});

describe("placeMarkerLabels", () => {
  // "Today" and "Stop" are 37 and 30 wide.
  const place = (markers: [text: string, at: number][], width = 400) => {
    const { rows, places } = placeMarkerLabels(
      markers.map(([key, at]) => ({ key, at, text: key })),
      width,
    );
    return {
      rows,
      labels: Object.fromEntries(
        [...places].map(([key, { anchor, row }]) => [key, `${anchor} ${row}`]),
      ),
    };
  };

  it("turns two labels away from each other only when they would touch", () => {
    expect(
      place([
        ["Stop", 160],
        ["Today", 100],
      ]),
    ).toEqual({ rows: 1, labels: { Today: "middle 0", Stop: "middle 0" } });
    expect(
      place([
        ["Stop", 120],
        ["Today", 100],
      ]),
    ).toEqual({ rows: 1, labels: { Today: "end 0", Stop: "start 0" } });
  });

  it("puts a label a row below when the rules are too close, or the edge is", () => {
    expect(
      place([
        ["Today", 100],
        ["Stop", 101],
      ]),
    ).toEqual({ rows: 2, labels: { Today: "middle 0", Stop: "start 1" } });
    expect(
      place([
        ["Today", 370],
        ["Stop", 385],
      ]),
    ).toEqual({ rows: 2, labels: { Today: "middle 0", Stop: "middle 1" } });
  });

  it("runs a rule up to its label unless a lower label is in the way", () => {
    const { places } = placeMarkerLabels(
      [
        { key: "a", at: 370, text: "Today" },
        { key: "b", at: 385, text: "Stop" },
        { key: "c", at: 100, text: "Turned" },
      ],
      400,
    );
    expect(places.get("a")?.connects).toBe(false);
    expect(places.get("c")?.connects).toBe(true);
  });
});
