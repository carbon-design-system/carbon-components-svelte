// @ts-check
import { fitLabel } from "../Chart/label-layout.js";
import { niceDomain, ticks } from "../utils/ticks.js";

const TURN = Math.PI * 2;
/** From the end of an axis to its name. */
const TO_NAME = 12;
/** Half a line of text. */
const HALF_LINE = 8;
/** Rings closer than a line of text share a label. */
const LINE = 12;
/** The part of the width that the names leave to the web at least. */
const LEAST = 0.25;

/** @param {number} n */
const round = (n) => Math.round(n * 10) / 10;

/**
 * One axis for each name, in the order of the rows. Rows of the same series
 * on the same axis are summed.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {{ axis: (row: T, index: number) => unknown; value: (row: T, index: number) => unknown; series: (row: T, index: number) => unknown }} read
 * @returns {import("./radar-geometry.d.ts").RadarValues}
 */
export function readRadar(rows, read) {
  const axes = [...new Set(rows.map((row, i) => String(read.axis(row, i))))];
  /** @type {Map<string, Array<number | null>>} */
  const series = new Map();
  for (const [i, row] of rows.entries()) {
    const key = String(read.series(row, i));
    const values = series.get(key) ?? axes.map(() => null);
    series.set(key, values);
    const raw = read.value(row, i);
    // `Number(null)` is 0, which would be a value.
    if (raw === null || raw === undefined || !Number.isFinite(Number(raw)))
      continue;
    const at = axes.indexOf(String(read.axis(row, i)));
    values[at] = (values[at] ?? 0) + Number(raw);
  }
  return {
    axes,
    series: [...series].map(([key, values]) => ({ key, values })),
  };
}

/**
 * The end of a scale that all the values fit on.
 * @param {ReadonlyArray<{ values: ReadonlyArray<number | null> }>} series
 */
export function radarMax(series) {
  const top = Math.max(
    0,
    ...series.flatMap(({ values }) => values.map((value) => value ?? 0)),
  );
  return top > 0 ? niceDomain(0, top, 5)[1] : 1;
}

/**
 * The width of a name in two lines, broken where they are as even as can be.
 * @param {string} name
 * @param {(text: string) => number} widthOf
 */
function widthInTwo(name, widthOf) {
  const words = name.split(" ");
  return Math.min(
    ...words.map((_, i) =>
      Math.max(
        widthOf(words.slice(0, i + 1).join(" ")),
        widthOf(words.slice(i + 1).join(" ")),
      ),
    ),
  );
}

/**
 * A name in one line or, where that is too long, in two. The last one is cut
 * when it doesn't fit either.
 *
 * @param {string} name
 * @param {number} room
 * @param {(text: string) => number} widthOf
 */
function breakName(name, room, widthOf) {
  if (widthOf(name) <= room) return [name];
  const words = name.split(" ");
  let first = words.length - 1;
  while (first > 0 && widthOf(words.slice(0, first).join(" ")) > room) first--;
  if (first === 0) return [fitLabel(name, room, widthOf)];
  return [
    words.slice(0, first).join(" "),
    fitLabel(words.slice(first).join(" "), room, widthOf),
  ];
}

/**
 * A web that leaves room for the names around it.
 *
 * @param {ReadonlyArray<string>} names
 * @param {{ width: number; radius: number; widthOf: (text: string) => number }} options
 * @returns {import("./radar-geometry.d.ts").RadarWeb}
 */
export function layoutWeb(names, { width: most, radius: wanted, widthOf }) {
  const angles = names.map((_, i) => (i / names.length) * TURN);
  const sides = angles.map((angle) => {
    const sin = Math.sin(angle);
    return Math.abs(sin) < 0.1 ? 0 : sin;
  });
  const half = most / 2;
  const fitting = sides.map((side, i) => {
    if (side === 0) return wanted;
    const radiusFor = (/** @type {number} */ width) =>
      (half - width) / Math.abs(side) - TO_NAME;
    const whole = radiusFor(widthOf(names[i]));
    return whole >= wanted ? whole : radiusFor(widthInTwo(names[i], widthOf));
  });
  const radius = Math.floor(
    Math.max(
      Math.min(wanted, most * LEAST),
      Math.min(wanted, half, ...fitting),
    ),
  );
  const reach = radius + TO_NAME;
  const lines = sides.map((side, i) =>
    side === 0
      ? [fitLabel(names[i], most, widthOf)]
      : breakName(names[i], half - Math.abs(side) * reach, widthOf),
  );
  const wide = Math.max(
    radius,
    ...sides.map((side, i) => {
      const width = Math.max(...lines[i].map(widthOf));
      return Math.min(
        half,
        side === 0 ? width / 2 : Math.abs(side) * reach + width,
      );
    }),
  );
  const ups = angles.map((angle) => Math.cos(angle) * reach);
  const cx = round(wide);
  const cy = round(
    Math.max(radius, ...ups.map((up, i) => up + HALF_LINE * lines[i].length)),
  );
  const below = Math.max(
    0,
    ...ups.map((up, i) => HALF_LINE * lines[i].length - up),
  );
  return {
    width: cx * 2,
    height: Math.ceil(cy + below),
    cx,
    cy,
    radius,
    axes: angles.map((angle, i) => ({
      x: round(cx + Math.sin(angle) * radius),
      y: round(cy - Math.cos(angle) * radius),
      labelX: round(cx + sides[i] * reach),
      labelY: round(cy - ups[i]),
      anchor: sides[i] > 0 ? "start" : sides[i] < 0 ? "end" : "middle",
      lines: lines[i],
    })),
  };
}

/**
 * A point on an axis, `part` of the way out.
 * @param {import("./radar-geometry.d.ts").RadarWeb} web
 * @param {number} index
 * @param {number} part
 */
function along({ axes, cx, cy }, index, part) {
  const { x, y } = axes[index];
  return { x: round(cx + (x - cx) * part), y: round(cy + (y - cy) * part) };
}

/**
 * Rings at round values, up to `max`.
 *
 * @param {import("./radar-geometry.d.ts").RadarWeb} web
 * @param {number} max
 * @returns {import("./radar-geometry.d.ts").RadarRing[]}
 */
export function layoutRings(web, max) {
  if (web.axes.length === 0) return [];
  const levels = ticks(0, max, 5).filter((level) => level > 0);
  // The numbers stand between two axes, which one or two don't have.
  const isWeb = web.axes.length > 2;
  const down = Math.cos(Math.PI / web.axes.length) ** 2 * web.radius;
  const stride = Math.ceil((LINE * levels.length) / down);
  return levels.map((value, i) => {
    const points = web.axes.map((_, axis) => along(web, axis, value / max));
    const first = points[0];
    const last = points[points.length - 1];
    return {
      value,
      d: `M${points.map(({ x, y }) => `${x},${y}`).join("L")}Z`,
      label:
        isWeb && (levels.length - 1 - i) % stride === 0
          ? {
              x: round((first.x + last.x) / 2),
              y: round((first.y + last.y) / 2),
            }
          : null,
    };
  });
}

/**
 * @param {import("./radar-geometry.d.ts").RadarWeb} web
 * @param {ReadonlyArray<number | null>} values
 * @param {number} max
 * @returns {import("./radar-geometry.d.ts").RadarShape}
 */
export function layoutShape(web, values, max) {
  const points = values.map((value, i) =>
    value === null
      ? null
      : along(web, i, Math.min(Math.max(value / max, 0), 1)),
  );
  const isWhole = points.every(Boolean);
  // The last axis is next to the first, so a line can go on past the top.
  const line = points
    .map((point, i) => {
      const next = points[(i + 1) % points.length];
      return point && next ? `M${point.x},${point.y}L${next.x},${next.y}` : "";
    })
    .join("");
  const area = `M${points.map((point) => `${point?.x},${point?.y}`).join("L")}Z`;
  return { line: isWhole ? area : line, area: isWhole ? area : "", points };
}

/**
 * The axis nearest to a point, by its angle, or -1 without one.
 *
 * @param {import("./radar-geometry.d.ts").RadarWeb} web
 * @param {number} x
 * @param {number} y
 */
export function nearestAxis({ axes, cx, cy }, x, y) {
  if (axes.length === 0) return -1;
  // 0 at the top, and more clockwise.
  const angle = (Math.atan2(x - cx, cy - y) + TURN) % TURN;
  return Math.round((angle / TURN) * axes.length) % axes.length;
}
