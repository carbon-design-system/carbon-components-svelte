import {
  describeRadar,
  RADAR_WORDS,
} from "carbon-components-svelte/viz/RadarChart/describe-radar.js";
import {
  layoutRings,
  layoutShape,
  layoutWeb,
  nearestAxis,
  radarMax,
  readRadar,
} from "carbon-components-svelte/viz/RadarChart/radar-geometry.js";

const read = {
  axis: (row: [string, string, unknown]) => row[0],
  series: (row: [string, string, unknown]) => row[1],
  value: (row: [string, string, unknown]) => row[2],
};

const webOf = (names: string[], radius: number, width = 640) =>
  layoutWeb(names, { width, radius, widthOf: (text) => text.length * 8 });

describe("radar geometry", () => {
  it("sums rows of one series on one axis, and tells missing from zero", () => {
    const rows: Array<[string, string, unknown]> = [
      ["a", "x", 1],
      ["b", "x", null],
      ["a", "x", 2],
      ["b", "y", 0],
      ["a", "y", "no"],
    ];
    expect(readRadar(rows, read)).toEqual({
      axes: ["a", "b"],
      series: [
        { key: "x", values: [3, null] },
        { key: "y", values: [null, 0] },
      ],
    });
  });

  it("breaks a name in two lines before the web gets smaller", () => {
    const names = ["Price", "Clarity of invoices", "Speed", "Contact"];
    const [wide, narrow] = [640, 460].map((width) => webOf(names, 120, width));
    expect(wide.radius).toBe(120);
    expect(wide.axes[1].lines).toEqual(["Clarity of invoices"]);
    expect(narrow.radius).toBe(120);
    expect(narrow.axes[1].lines).toEqual(["Clarity of", "invoices"]);
  });

  it("shrinks the web so the names beside it fit, and cuts them last", () => {
    const names = ["Price", "Clarity of invoices", "Speed", "Contact"];
    const small = webOf(names, 120, 380);
    // Half the width, less the longer line and the gap to it.
    expect(small.radius).toBe(190 - 80 - 12);
    const smallest = webOf(names, 120, 280);
    expect(smallest.radius).toBe(70);
    expect(smallest.axes[1].lines).toEqual(["Clarity", "of inv…"]);
    expect(smallest.width).toBeLessThanOrEqual(280);
  });

  it("puts rings at round values, with fewer labels on a small web", () => {
    const labels = (count: number, radius: number) =>
      layoutRings(webOf(["a", "b", "c", "d"].slice(0, count), radius), 10).map(
        ({ value, label }) => label && value,
      );
    expect(labels(4, 120)).toEqual([2, 4, 6, 8, 10]);
    expect(labels(4, 40)).toEqual([null, 4, null, null, 10]);
    // Two axes have no room between them.
    expect(labels(2, 120)).toEqual([null, null, null, null, null]);
  });

  it("opens a line where a value is missing, also over the top", () => {
    const web = webOf(["a", "b", "c", "d"], 100);
    const open = layoutShape(web, [10, 5, null, 5], 10);
    expect(open.area).toBe("");
    expect(open.line.match(/M/g)).toHaveLength(2);
    expect(open.points[2]).toBeNull();
    expect(layoutShape(web, [10, 5, 1, 5], 10).area).not.toBe("");
  });

  it("keeps a value past the end of the scale at the end", () => {
    const web = webOf(["a", "b", "c"], 100);
    const [point] = layoutShape(web, [40, 1, 1], 10).points;
    expect(point).toEqual({ x: web.axes[0].x, y: web.axes[0].y });
  });

  it("finds the axis by the angle", () => {
    const web = webOf(["a", "b", "c", "d"], 100);
    expect(nearestAxis(web, web.cx - 5, web.cy - 90)).toBe(0);
    expect(nearestAxis(web, web.cx + 20, web.cy + 3)).toBe(1);
    expect(nearestAxis(web, web.cx - 80, web.cy)).toBe(3);
  });

  it("has a scale without values", () => {
    expect(radarMax([])).toBe(1);
    expect(radarMax([{ values: [null, 8.6] }])).toBe(10);
  });
});

it("says the ends of each series with two values", () => {
  const { summary } = describeRadar(
    {
      axes: ["Price", "Speed", "Contact"],
      series: [
        { key: "Halden", values: [4, 9, 7] },
        { key: "New", values: [null, 3, null] },
        { key: "Average", values: [6.5, 6.5, 6.5] },
      ],
    },
    String,
    RADAR_WORDS,
  );
  expect(summary).toBe(
    "3 measures, 3 series. Halden: highest at Speed, 9, lowest at Price, 4. Average: 6.5 for all.",
  );
});
