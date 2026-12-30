// @ts-check
import { fitLabel } from "../Chart/label-layout.js";
import { breakName, widthInTwo } from "../utils/break-name.js";
import { pathArc } from "../utils/path-arc.js";
import { spreadLabels } from "../utils/spread-labels.js";

const TURN = Math.PI * 2;
/** Between two names on the circle, in radians. */
const PAD = 0.04;
/** How wide the ring is, in pixels. */
const RING = 12;
/** From the ring to a name. */
const TO_NAME = 10;
const LINE = 16;
/** Between names of two lines, more than between the lines of one. */
const APART = 6;
/**
 * A name loses its amount before the circle gets smaller than this, and then
 * breaks in two lines.
 */
const SMALL = 88;
/** The shortest part of the ring, so a name that sends nothing has one too. */
const LEAST_ARC = 2;
/** Names are cut before the circle gets smaller than this. */
const LEAST = 56;
/** What the circle gives up for names that are cut where they moved to. */
const GIVES = 16;

/**
 * One part of the circle for each name, as long as what it sends. A ribbon
 * joins two names, and each end is as wide as what that name sends.
 *
 * @param {ReadonlyArray<string>} names Clockwise from the top.
 * @param {ReadonlyArray<{ source: string; target: string; value: number }>} links
 * @returns {import("./chord-geometry.d.ts").Chord}
 */
export function buildChord(names, links) {
  const places = new Map(names.map((name, i) => [name, i]));
  /** @type {Array<Map<number, number>>} */
  const sums = names.map(() => new Map());
  for (const { source, target, value } of links) {
    const from = places.get(source);
    const to = places.get(target);
    if (from !== undefined && to !== undefined) {
      sums[from].set(to, (sums[from].get(to) ?? 0) + value);
    }
  }
  const amounts = sums.map((sum) => names.map((_, i) => sum.get(i) ?? 0));
  const sent = amounts.map((row) => row.reduce((sum, value) => sum + value, 0));
  const total = sent.reduce((sum, value) => sum + value, 0);
  const pad = names.length > 1 ? Math.min(PAD, TURN / 4 / names.length) : 0;
  const scale = total > 0 ? (TURN - pad * names.length) / total : 0;

  let angle = pad / 2;
  /** @type {Array<Array<[number, number]>>} */
  const ends = [];
  const groups = names.map((name, i) => {
    const start = angle;
    ends.push(
      amounts[i].map((value) => {
        const from = angle;
        angle += value * scale;
        return [from, angle];
      }),
    );
    const end = angle;
    angle += pad;
    return {
      name,
      sent: sent[i],
      received: amounts.reduce((sum, row) => sum + row[i], 0),
      start,
      end,
    };
  });

  const ribbons = names.flatMap((_, i) =>
    names.slice(i).flatMap((_name, offset) => {
      const j = i + offset;
      const there = amounts[i][j];
      const back = i === j ? 0 : amounts[j][i];
      if (there + back === 0) return [];
      // The name that sends more is the source, and gives the color.
      const [from, to] = there >= back ? [i, j] : [j, i];
      return [
        {
          source: from,
          target: to,
          forward: Math.max(there, back),
          backward: Math.min(there, back),
          ends: /** @type {[[number, number], [number, number]]} */ ([
            ends[from][to],
            ends[to][from],
          ]),
        },
      ];
    }),
  );
  return { groups, ribbons };
}

/**
 * The size of the circle and the places of the names around it. A narrow
 * place makes the circle smaller, and not the text.
 *
 * @param {import("./chord-geometry.d.ts").Chord} chord
 * @param {import("./chord-geometry.d.ts").CircleOptions} options
 * @returns {import("./chord-geometry.d.ts").ChordCircle}
 */
export function layoutCircle({ groups }, { width, diameter, widthOf }) {
  const half = width / 2;
  const wanted = Math.min(diameter, width) / 2;
  const sides = groups.map(({ start, end }) => {
    const middle = (start + end) / 2;
    return { sin: Math.sin(middle), cos: Math.cos(middle) };
  });
  /** @param {(group: { name: string; sent: number }) => number} widthIn */
  const radiusFor = (widthIn) =>
    Math.min(
      wanted,
      ...groups.map(
        (group, i) =>
          (half - widthIn(group)) / Math.max(0.01, Math.abs(sides[i].sin)) -
          TO_NAME,
      ),
    );
  const nameWidth = (/** @type {{ name: string }} */ { name }) =>
    widthOf.name(name);
  const bothWidth = (
    /** @type {{ name: string; sent: number }} */ { name, sent },
  ) => widthOf.name(name) + widthOf.value(sent);
  const withValues = radiusFor(bothWidth);
  const hasValues = withValues >= Math.min(wanted, SMALL);
  const whole = hasValues ? withValues : radiusFor(nameWidth);
  const fitting =
    whole >= Math.min(wanted, SMALL)
      ? whole
      : radiusFor(({ name }) => widthInTwo(name, widthOf.name));
  const least = Math.min(wanted, LEAST);
  const largest = Math.floor(Math.max(least, fitting));

  /**
   * @param {number} reach From the middle of the circle to the names.
   * @param {number} gap Between the middles of two names.
   * @param {typeof breakName} fit
   */
  const place = (reach, gap, fit) => {
    const heights = sides.map(({ cos }) => -cos * reach);
    for (const isRight of [true, false]) {
      const side = sides.flatMap(({ sin }, i) =>
        sin >= 0 === isRight ? [i] : [],
      );
      const apart = spreadLabels(
        side.map((i) => heights[i]),
        gap,
        -reach,
        reach,
      );
      side.forEach((i, at) => {
        heights[i] = apart[at];
      });
    }
    return groups.map((group, i) => {
      const y = heights[i];
      // Moved along the circle, or it would be in the ring or far from it.
      const x = Math.sqrt(Math.max(0, reach ** 2 - y ** 2));
      const isRight = sides[i].sin >= 0;
      const amount = hasValues ? widthOf.value(group.sent) : 0;
      const lines = fit(group.name, half - x - amount, widthOf.name);
      return {
        lines,
        x: round(isRight ? x : -x),
        y: round(y),
        anchor: /** @type {"start" | "end"} */ (isRight ? "start" : "end"),
        far: x + Math.max(...lines.map(widthOf.name)) + amount,
      };
    });
  };
  // Two lines need more room between the names. Without it, names are cut.
  const placeAt = (/** @type {number} */ reach) =>
    [LINE, LINE * 1.5 + APART, LINE * 2 + APART]
      .map((gap) => place(reach, gap, breakName))
      .find((all) => isApart(all, reach)) ??
    place(reach, LINE, (name, room, measure) => [
      fitLabel(name, room, measure),
    ]);
  let radius = largest;
  let labels = placeAt(radius + TO_NAME);
  for (let by = 4; by <= GIVES && isCut(labels, groups); by += 4) {
    if (largest - by < least) break;
    const smaller = placeAt(largest - by + TO_NAME);
    if (isCut(smaller, groups)) continue;
    radius = largest - by;
    labels = smaller;
  }
  const reach = radius + TO_NAME;
  const wide = Math.ceil(
    Math.min(half, Math.max(radius, ...labels.map(({ far }) => far))),
  );
  const tall = Math.ceil(
    Math.max(
      reach + LINE / 2,
      ...labels.map(({ y, lines }) => Math.abs(y) + halfOf(lines)),
    ),
  );
  return {
    width: wide * 2,
    height: tall * 2,
    cx: wide,
    cy: tall,
    radius,
    hasValues,
    labels: labels.map(({ far, ...label }) => label),
  };
}

/**
 * @param {ReadonlyArray<{ lines: string[] }>} labels
 * @param {ReadonlyArray<{ name: string }>} groups
 */
function isCut(labels, groups) {
  return labels.some(({ lines }, i) => lines.join(" ") !== groups[i].name);
}

/** @param {ReadonlyArray<string>} lines */
function halfOf(lines) {
  return (lines.length * LINE) / 2;
}

/**
 * Whether no name is on another or reads as a part of it, or is above or
 * below the circle.
 *
 * @param {ReadonlyArray<{ lines: string[]; y: number; anchor: string }>} labels
 * @param {number} reach
 */
function isApart(labels, reach) {
  if (labels.some(({ y }) => Math.abs(y) > reach + 0.1)) return false;
  return ["start", "end"].every((anchor) => {
    const side = labels
      .filter((label) => label.anchor === anchor)
      .sort((a, b) => a.y - b.y);
    const apart = side.some(({ lines }) => lines.length > 1) ? APART : 0;
    return side.every(
      ({ y, lines }, i) =>
        i === 0 ||
        y - side[i - 1].y >=
          halfOf(lines) + halfOf(side[i - 1].lines) + apart - 0.1,
    );
  });
}

/**
 * @param {{ start: number; end: number }} group
 * @param {number} radius
 */
export function groupArc(group, radius) {
  const short = Math.max(0, LEAST_ARC / radius - (group.end - group.start));
  const start = group.start - short / 2;
  const end = group.end + short / 2;
  return pathArc({
    innerRadius: radius - RING,
    outerRadius: radius,
    startAngle: start,
    endAngle: end,
  });
}

/**
 * From one part of the ring through the middle to the other.
 *
 * @param {{ source: number; target: number; ends: [[number, number], [number, number]] }} ribbon
 * @param {number} radius
 */
export function ribbonPath({ source, target, ends: [from, to] }, radius) {
  const inner = radius - RING;
  const point = (/** @type {number} */ angle) =>
    `${round(inner * Math.sin(angle))},${round(-inner * Math.cos(angle))}`;
  const along = (/** @type {[number, number]} */ [start, end]) =>
    `A${inner},${inner},0,${end - start > Math.PI ? 1 : 0},1,${point(end)}`;
  const out = `M${point(from[0])}${along(from)}Q0,0 `;
  return source === target
    ? `${out}${point(from[0])}Z`
    : `${out}${point(to[0])}${along(to)}Q0,0 ${point(from[0])}Z`;
}

/** @param {number} value */
function round(value) {
  return Math.round(value * 100) / 100;
}
