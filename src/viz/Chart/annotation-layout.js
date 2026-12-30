// @ts-check
// Where the labels of `ChartAnnotations` go, clear of the data and each other.
import { inside, labelWidth, overlaps } from "./label-layout.js";
import { yScaleOf } from "./model.js";

/** @typedef {import("./context.d.ts").ChartRect} Rect */

const HEIGHT = 16;
/** From the point to its label, nearest first. */
const DISTANCES = [8, 24, 40, 56];
const NEAREST = DISTANCES[0];
/** Keeps a label off the axes. */
const INSET = 8;
const GAP = 2;
/** Between the places on a line that a label keeps clear of. */
const STEP = 4;
const RADIUS = 4;
/** The part of its slot that a bar fills. */
const BAR = 0.7;

/**
 * A given x as the chart counts it: the number of its slot where x is a
 * category. `NaN` for a category the chart doesn't have.
 * @param {import("./model.d.ts").ChartScales} scales
 * @param {number | Date | string} x
 */
export function dataX(scales, x) {
  const value = typeof x === "string" ? x : Number(x);
  if (scales.kind !== "category") return Number(value);
  const slot =
    scales.bandValues && typeof value === "number"
      ? scales.bandValues.indexOf(value)
      : scales.categories.indexOf(String(value));
  return slot === -1 ? Number.NaN : slot;
}

/**
 * Small boxes along a line.
 * @param {number} x0
 * @param {number} y0
 * @param {number} x1
 * @param {number} y1
 * @returns {Rect[]}
 */
function boxesAlong(x0, y0, x1, y1) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / STEP);
  if (!Number.isFinite(steps)) return [];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const part = steps === 0 ? 0 : i / steps;
    return {
      x: x0 + (x1 - x0) * part - 1,
      y: y0 + (y1 - y0) * part - 1,
      width: 2,
      height: 2,
    };
  });
}

/**
 * What the data covers: the lines through it, or the bars.
 * @param {ReadonlyArray<import("./model.d.ts").ChartGroup<any>>} groups
 * @param {import("./model.d.ts").ChartScales} scales
 * @param {boolean} bars
 */
function boxesOfData(groups, scales, bars) {
  const { horizontal, step = 0 } = scales;
  return groups
    .filter((group) => !group.hidden)
    .flatMap((group) => {
      const scale = yScaleOf(scales, group);
      const points = Array.from(group.xs, (x, i) => {
        const along = scales.x.map(x);
        const across = scale.map(group.ys[i]);
        return horizontal ? [across, along] : [along, across];
      });
      if (!bars) {
        return points
          .slice(1)
          .flatMap(([x, y], i) => boxesAlong(points[i][0], points[i][1], x, y));
      }
      const width = step * BAR;
      return points
        .filter((point) => point.every(Number.isFinite))
        .map(([x, y]) =>
          horizontal
            ? {
                x: Math.min(x, scale.start),
                y: y - width / 2,
                width: Math.abs(x - scale.start),
                height: width,
              }
            : {
                x: x - width / 2,
                y: Math.min(y, scale.start),
                width,
                height: Math.abs(y - scale.start),
              },
        );
    });
}

/**
 * The places for a label around its point, best first: over a bar, or past
 * the end of one that lies, else beside the point.
 * @param {{ x: number; y: number }} point
 * @param {number} width
 * @param {boolean} bars
 * @param {boolean} horizontal
 * @returns {Rect[]}
 */
function placesAround({ x, y }, width, bars, horizontal) {
  const size = { width, height: HEIGHT };
  return [
    ...(bars
      ? DISTANCES.map((away) =>
          horizontal
            ? { x: x + away, y: y - HEIGHT / 2, ...size }
            : { x: x - width / 2, y: y - away - HEIGHT, ...size },
        )
      : []),
    ...DISTANCES.flatMap((away) =>
      [y - away - HEIGHT, y + away].flatMap((top) => [
        { x: x + NEAREST, y: top, ...size },
        { x: x - NEAREST - width, y: top, ...size },
      ]),
    ),
  ];
}

/**
 * From the edge of a point to the near side of its label.
 * @param {{ x: number; y: number }} point
 * @param {Rect} box
 * @returns {{ x1: number; y1: number; x2: number; y2: number }}
 */
function leaderTo({ x, y }, box) {
  const x2 = Math.min(Math.max(x, box.x), box.x + box.width);
  const beside = x2 !== x;
  const y2 = beside
    ? box.y + box.height / 2
    : box.y < y
      ? box.y + box.height
      : box.y;
  const part = RADIUS / Math.hypot(x2 - x, y2 - y);
  return { x1: x + (x2 - x) * part, y1: y + (y2 - y) * part, x2, y2 };
}

/**
 * The width of a label is estimated, so its text starts at the side that its
 * line leads to.
 * @param {number} x
 * @param {Rect} box
 */
function textIn(x, box) {
  const y = box.y + box.height - 4;
  if (box.x > x) return { x: box.x + 2, y, anchor: "start" };
  const end = box.x + box.width;
  if (end < x) return { x: end - 2, y, anchor: "end" };
  return { x, y, anchor: "middle" };
}

/**
 * The annotations on the plot, each with the box of its label. The label
 * takes the nearest place that is clear of the data. Without one it may
 * cross a line, but never a point or another label: then it has no box.
 *
 * @template {import("./annotation-layout.d.ts").ChartAnnotation} Item
 * @param {ReadonlyArray<Item>} items
 * @param {ReadonlyArray<import("./model.d.ts").ChartGroup<any>>} groups
 * @param {import("./model.d.ts").ChartScales} scales
 * @param {boolean} [bars] Whether the data is drawn as bars.
 * @returns {import("./annotation-layout.d.ts").PlacedAnnotation<Item>[]}
 */
export function placeAnnotations(items, groups, scales, bars = false) {
  const { plot, horizontal } = scales;
  const points = items
    .map((item, index) => {
      const along = scales.x.map(dataX(scales, item.x));
      const across = scales.y.map(item.y);
      const [x, y] = horizontal ? [across, along] : [along, across];
      return { index, item, x, y };
    })
    .filter(
      ({ x, y }) =>
        x >= plot.x0 - 0.5 &&
        x <= plot.x1 + 0.5 &&
        y >= plot.y0 - 0.5 &&
        y <= plot.y1 + 0.5,
    );
  if (points.length === 0) return [];

  const bounds = {
    x0: plot.x0 + INSET,
    x1: plot.x1 - INSET,
    // The halo of the text covers the top line of the grid.
    y0: plot.y0 - INSET / 2,
    y1: plot.y1 - INSET,
  };
  const markers = points.map(({ x, y }) => ({
    x: x - RADIUS,
    y: y - RADIUS,
    width: RADIUS * 2,
    height: RADIUS * 2,
  }));
  const data = boxesOfData(groups, scales, bars);
  /** @type {Rect[]} */
  const leaders = [];
  /** @type {Map<number, NonNullable<import("./annotation-layout.d.ts").PlacedAnnotation<Item>["label"]>>} */
  const labels = new Map();

  /**
   * @param {Rect} box
   * @param {ReadonlyArray<Rect>} others
   */
  const isClear = (box, others) =>
    others.every((other) => !overlaps(box, other, GAP));

  for (const avoid of [data, []]) {
    for (const point of points) {
      if (!point.item.label || labels.has(point.index)) continue;
      const width = labelWidth(point.item.label);
      for (const box of placesAround(point, width, bars, horizontal)) {
        const taken = [...labels.values()].map((label) => label.box);
        if (!inside(box, bounds) || !isClear(box, taken)) continue;
        if (![markers, leaders, avoid].every((list) => isClear(box, list)))
          continue;
        const leader = leaderTo(point, box);
        const drawn = boxesAlong(leader.x1, leader.y1, leader.x2, leader.y2);
        if (!drawn.every((part) => isClear(part, taken))) continue;
        labels.set(point.index, { box, leader, text: textIn(point.x, box) });
        leaders.push(...drawn);
        break;
      }
    }
  }
  return points.map((point) => ({
    ...point,
    label: labels.get(point.index) ?? null,
  }));
}
