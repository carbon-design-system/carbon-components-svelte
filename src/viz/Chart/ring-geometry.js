// @ts-check
import { pathArc } from "../utils/path-arc.js";

const TAU = Math.PI * 2;

/** The lightest that the outer ring gets. */
const LIGHTEST = 0.4;
const FADE = 0.16;

/** Half the height of a figure, and of a letter, in the two lines. */
const FIGURE = 7;
/** How far the outer edge of each line is from the middle. */
const NAME_REACH = 18;
const VALUE_REACH = 16;

/**
 * Rings around a hole, all of the same width.
 * @param {ReadonlyArray<Pick<import("./ring-geometry.d.ts").ChartRingPart, "ring" | "x0" | "x1">>} parts
 * @param {{ side: number; innerRadius: number; faded: boolean }} options
 */
export function ringArcs(parts, { side, innerRadius, faded }) {
  const radius = side / 2;
  const hole = radius * Math.min(Math.max(innerRadius, 0), 0.9);
  const rings = parts.reduce((most, { ring }) => Math.max(most, ring + 1), 1);
  const step = (radius - hole) / rings;
  // Many rings fade less each, so the last one still shows.
  const fade = faded ? Math.min(FADE, (1 - LIGHTEST) / rings) : 0;
  const arcs = parts.map(({ ring, x0, x1 }) => {
    const from = hole + ring * step;
    const startAngle = (x0 / 100) * TAU;
    const endAngle = (x1 / 100) * TAU;
    const middle = (startAngle + endAngle) / 2;
    const reach = from + step / 2;
    return {
      d: pathArc({
        cx: radius,
        cy: radius,
        innerRadius: from,
        outerRadius: from + step,
        startAngle,
        endAngle,
      }),
      opacity: 1 - ring * fade,
      x: radius + reach * Math.sin(middle),
      y: radius - reach * Math.cos(middle),
    };
  });
  return { hole, arcs };
}

/**
 * The parts that light up with one of them: the way to it from the center.
 * @param {ReadonlyArray<import("./ring-geometry.d.ts").ChartRingPart>} parts
 * @param {import("./ring-geometry.d.ts").ChartRingPart} part
 * @returns {Set<string>}
 */
export function wayTo(parts, part) {
  const byId = new Map(parts.map((each) => [each.id, each]));
  /** @type {Set<string>} */
  const way = new Set();
  /** @type {import("./ring-geometry.d.ts").ChartRingPart | undefined} */
  let at = part;
  while (at && !way.has(at.id)) {
    way.add(at.id);
    at = byId.get(at.parent ?? "");
  }
  return way;
}

/**
 * What the hole has room for. The name goes before the value does, and
 * neither is cut.
 * @param {number} hole The radius.
 * @param {number} nameWidth
 * @param {number} valueWidth
 */
export function holeText(hole, nameWidth, valueWidth) {
  const across = (/** @type {number} */ reach) =>
    2 * Math.sqrt(Math.max(0, hole ** 2 - reach ** 2));
  const hasBoth =
    nameWidth <= across(NAME_REACH) && valueWidth <= across(VALUE_REACH);
  return {
    hasName: hasBoth && nameWidth > 0,
    hasValue: hasBoth || valueWidth <= across(FIGURE),
  };
}
