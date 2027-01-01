// @ts-check
// Points on a map, as circles sized by their value.
import { projectPosition } from "./geo-path.js";
import { vizColor } from "./tokens.js";

/** Around a circle, for the line of a selected one. */
const RING = 5;
/** Half of the 24 pixels a small circle can be pressed in. */
const REACH = 12;

/** From this width on, circles have the size they are given. */
const FULL_WIDTH = 600;

/**
 * The smallest and the largest radius on a map of this width. Large circles
 * would cover the regions of a narrow one.
 *
 * @param {readonly [number, number]} sizeRange
 * @param {number} width
 * @returns {[number, number]}
 */
export function fitSizes([smallest, largest], width) {
  const fitted = largest * Math.min(1, width / FULL_WIDTH);
  return [smallest, Math.max(smallest, fitted)];
}

/** @param {number | null | undefined} value */
function valueOf(value) {
  return value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
    ? null
    : Number(value);
}

/**
 * The points by name, each with its place on the plane and its radius. One
 * outside the map has no place.
 *
 * @param {ReadonlyArray<import("./map-points.d.ts").MapPoint>} points
 * @param {import("./geo-path.d.ts").GeoPlane} plane
 * @param {{ projection: import("./geo-path.d.ts").GeoProjection; sizeRange: readonly [number, number]; locale?: string }} options
 * @returns {import("./map-points.d.ts").MapMark[]}
 */
export function placePoints(points, plane, options) {
  const { projection, sizeRange, locale } = options;
  const marks = points.map((point, key) => {
    const [x, y] = projectPosition(point.at, projection);
    return {
      key,
      id: String(point.id ?? point.label),
      label: point.label,
      value: valueOf(point.value),
      color: vizColor(point.color),
      isPale: false,
      rows: [],
      point,
      x,
      y,
      r: 0,
      isOnMap: x >= plane.x0 && x <= plane.x1 && y >= plane.y0 && y <= plane.y1,
    };
  });

  const range = pointRange(marks);
  const [smallest, largest] = sizeRange;
  for (const mark of marks) {
    const share =
      range === null || mark.value === null
        ? 0
        : range[1] > range[0]
          ? (mark.value - range[0]) / (range[1] - range[0])
          : 1;
    // The area follows the value. A radius that did would overstate it.
    mark.r = Math.sqrt(
      smallest ** 2 + (largest ** 2 - smallest ** 2) * Math.max(0, share),
    );
  }
  return marks.sort((a, b) => a.label.localeCompare(b.label, locale));
}

/**
 * The lowest and the highest value on the map, or `null` without one.
 *
 * @param {ReadonlyArray<Pick<import("./map-points.d.ts").MapMark, "value" | "isOnMap">>} marks
 * @returns {[number, number] | null}
 */
export function pointRange(marks) {
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const { value, isOnMap } of marks) {
    if (value === null || !isOnMap) continue;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return low <= high ? [low, high] : null;
}

/**
 * How far from its center a circle is drawn, with its line.
 * @param {{ r: number }} mark
 */
export const roomOf = ({ r }) => r + RING;

/**
 * How far from its center a circle can be pressed.
 * @param {{ r: number }} mark
 */
export const reachOf = ({ r }) => Math.max(r, REACH);

/**
 * The circle at a place in the drawing, or -1. Where several can be pressed,
 * the closest center wins, so a small one on a large one stays within reach.
 *
 * @param {ReadonlyArray<{ x: number; y: number; r: number }>} marks
 * @param {number} x
 * @param {number} y
 */
export function markAt(marks, x, y) {
  let found = -1;
  let closest = Number.POSITIVE_INFINITY;
  for (const [index, mark] of marks.entries()) {
    const distance = Math.hypot(mark.x - x, mark.y - y);
    if (distance > reachOf(mark) || distance >= closest) continue;
    found = index;
    closest = distance;
  }
  return found;
}
