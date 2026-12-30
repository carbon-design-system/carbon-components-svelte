// @ts-check
import { fitLabel } from "../Chart/label-layout.js";
import { breakName, widthInTwo } from "../utils/break-name.js";

const TURN = Math.PI * 2;
/** The radius of a dot. */
const DOT = 5;
/** Between two dots of an axis. */
const APART = 1.5;
/** From the end of an axis to its name. */
const TO_NAME = 12;
const LINE = 16;
/**
 * A name loses its count before the axes get shorter than this, and then
 * breaks in two lines.
 */
const SHORT = 88;
/** Names are cut before the axes get shorter than this. */
const LEAST = 56;
/** Around the links, for the width of their lines. */
const AROUND = 4;
/** Where the axes start, as a part of their length. */
const HOLE = 0.2;

/**
 * An axis for each group out from the middle, clockwise from the top. The
 * nodes of an axis stand by their number, or by how many links they have, the
 * most far out. A narrow place makes the axes shorter, and not the text.
 *
 * @param {ReadonlyArray<string>} groups
 * @param {ReadonlyArray<{ group: string; links: ReadonlyArray<unknown>; position: number }>} nodes
 * @param {import("./hive-geometry.d.ts").HiveOptions} options
 * @returns {import("./hive-geometry.d.ts").HiveLayout}
 */
export function layoutHive(groups, nodes, options) {
  const { width, diameter, links, widthOf } = options;
  const half = width / 2;
  const wanted = Math.min(diameter, width) / 2;
  const axes = groups.map((group, i) => {
    const angle = (i / groups.length) * TURN;
    return {
      group,
      sin: Math.sin(angle),
      cos: Math.cos(angle),
      own: nodes.flatMap((node, place) =>
        node.group === group ? [place] : [],
      ),
    };
  });
  const isAside = (/** @type {(typeof axes)[number]} */ { sin }) =>
    Math.abs(sin) > 0.1;
  /** @param {(axis: (typeof axes)[number]) => number} widthIn */
  const lengthFor = (widthIn) =>
    Math.min(
      wanted,
      ...axes
        .filter(isAside)
        .map((axis) => (half - widthIn(axis)) / Math.abs(axis.sin) - TO_NAME),
    );
  const count = (/** @type {(typeof axes)[number]} */ { own }) =>
    widthOf.count(own.length);
  const withCounts = lengthFor(
    (axis) => widthOf.name(axis.group) + count(axis),
  );
  const hasCounts = withCounts >= Math.min(wanted, SHORT);
  const whole = hasCounts
    ? withCounts
    : lengthFor(({ group }) => widthOf.name(group));
  const fitting =
    whole >= Math.min(wanted, SHORT)
      ? whole
      : lengthFor(({ group }) => widthInTwo(group, widthOf.name));
  const length = Math.floor(Math.max(Math.min(wanted, LEAST), fitting));
  const start = length * HOLE;

  /** @type {Array<{ x: number; y: number; out: number }>} */
  const places = nodes.map(() => ({ x: 0, y: 0, out: 0 }));
  let dot = DOT;
  for (const { sin, cos, own } of axes) {
    if (own.length === 0) continue;
    const isGiven = own.every((place) =>
      Number.isFinite(nodes[place].position),
    );
    const amount = (/** @type {number} */ place) =>
      isGiven ? nodes[place].position : nodes[place].links.length;
    const sorted = [...own].sort((a, b) => amount(a) - amount(b) || a - b);
    const low = amount(sorted[0]);
    const span = amount(sorted[sorted.length - 1]) - low;
    const steps = Math.max(1, sorted.length - 1);
    dot = Math.min(dot, Math.max(2, (length - start) / steps / 2 - APART / 2));
    sorted.forEach((place, rank) => {
      const part =
        isGiven && span > 0
          ? (amount(place) - low) / span
          : sorted.length > 1
            ? rank / steps
            : 0.5;
      const out = start + part * (length - start);
      places[place] = { x: out * sin, y: -out * cos, out };
    });
  }

  const labels = axes.map((axis) => {
    const { group, sin, cos } = axis;
    const own = hasCounts ? count(axis) : 0;
    const x = isAside(axis) ? (length + TO_NAME) * sin : 0;
    const room = isAside(axis) ? half - Math.abs(x) : width;
    const lines = isAside(axis)
      ? breakName(group, room - own, widthOf.name)
      : [fitLabel(group, room - own, widthOf.name)];
    const wide = Math.max(...lines.map(widthOf.name)) + own;
    return {
      lines,
      x: round(x),
      y: round(-(length + LINE) * cos),
      anchor: /** @type {"start" | "middle" | "end"} */ (
        isAside(axis) ? (sin > 0 ? "start" : "end") : "middle"
      ),
      far: isAside(axis) ? Math.abs(x) + wide : wide / 2,
    };
  });
  const curves = links.map(({ source, target }) =>
    curveOf(
      places[source],
      places[target],
      nodes[source].group === nodes[target].group,
    ),
  );
  const reach = { x: dot * 2, up: dot * 2, down: dot * 2 };
  for (const { x, y } of curves.flatMap(walk)) {
    reach.x = Math.max(reach.x, Math.abs(x) + AROUND);
    reach.up = Math.max(reach.up, AROUND - y);
    reach.down = Math.max(reach.down, AROUND + y);
  }
  // Only as large as the axes, which with three of them leave the lower
  // quarter empty.
  const wide = Math.ceil(
    Math.min(half, Math.max(reach.x, ...labels.map(({ far }) => far))),
  );
  const top = Math.ceil(
    Math.max(
      reach.up,
      ...labels.map(({ y, lines }) => (lines.length * LINE) / 2 - y),
    ),
  );
  const bottom = Math.ceil(
    Math.max(
      reach.down,
      ...labels.map(({ y, lines }) => (lines.length * LINE) / 2 + y),
    ),
  );
  return {
    width: wide * 2,
    height: top + bottom,
    cx: wide,
    cy: top,
    dot,
    hasCounts,
    nodes: places,
    paths: curves.map(pathOf),
    axes: axes.map(({ group, sin, cos, own }, i) => ({
      group,
      count: own.length,
      x1: round(start * sin),
      y1: round(-start * cos),
      x2: round(length * sin),
      y2: round(-length * cos),
      label: {
        lines: labels[i].lines,
        x: labels[i].x,
        y: labels[i].y,
        anchor: labels[i].anchor,
      },
    })),
  };
}

/** @typedef {{ x: number; y: number }} Point */
/** @typedef {{ x: number; y: number; out: number }} Place */

/**
 * A curve that bends to the middle, so the links of two axes are a bundle. One
 * on a single axis bends out from it, and so does one between two axes that
 * face each other.
 *
 * @param {Place} from
 * @param {Place} to
 * @param {boolean} isSameAxis
 * @returns {Point[]} Its ends, with one or two handles between them.
 */
function curveOf(from, to, isSameAxis) {
  if (!isSameAxis) {
    // Two axes that face each other are one line, which hides a straight link.
    const cross = from.x * to.y - from.y * to.x;
    const isFacing = Math.abs(cross) < 0.01 * from.out * to.out;
    const aside = isFacing ? (0.5 * (from.out + to.out)) / from.out : 0;
    const x = (from.x + to.x) / 4 - aside * from.y;
    const y = (from.y + to.y) / 4 + aside * from.x;
    return [from, { x, y }, to];
  }
  const out = Math.max(from.out, 1);
  // Square to the axis.
  const [aside, down] = [-from.y / out, from.x / out];
  if (from === to) {
    const point = (/** @type {number} */ along) => ({
      x: from.x + 24 * aside + along * down,
      y: from.y + 24 * down - along * aside,
    });
    return [from, point(12), point(-12), to];
  }
  const bend = Math.max(Math.abs(from.out - to.out) * 0.6, 12);
  const x = (from.x + to.x) / 2 + bend * aside;
  const y = (from.y + to.y) / 2 + bend * down;
  return [from, { x, y }, to];
}

/** @param {ReadonlyArray<Point>} curve */
function pathOf(curve) {
  const [start, ...rest] = curve.map(({ x, y }) => `${round(x)},${round(y)}`);
  return `M${start}${rest.length === 2 ? "Q" : "C"}${rest.join(",")}`;
}

/**
 * Points along a curve, near enough to know where it goes.
 * @param {ReadonlyArray<Point>} curve
 */
function walk(curve) {
  return Array.from({ length: 9 }, (_, i) => {
    let points = curve;
    while (points.length > 1)
      points = points.slice(1).map((to, at) => ({
        x: points[at].x + ((to.x - points[at].x) * i) / 8,
        y: points[at].y + ((to.y - points[at].y) * i) / 8,
      }));
    return points[0];
  });
}

/**
 * The place of the nearest dot, or -1 if none is close.
 *
 * @param {ReadonlyArray<{ x: number; y: number }>} dots
 * @param {number} x
 * @param {number} y
 */
export function dotAt(dots, x, y) {
  let found = -1;
  let least = 16;
  dots.forEach((dot, i) => {
    const distance = Math.hypot(dot.x - x, dot.y - y);
    if (distance < least) {
      least = distance;
      found = i;
    }
  });
  return found;
}

/** @param {number} value */
function round(value) {
  return Math.round(value * 100) / 100;
}
