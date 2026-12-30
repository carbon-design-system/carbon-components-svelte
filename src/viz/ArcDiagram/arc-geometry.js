// @ts-check
import { breakName } from "../utils/break-name.js";

/** Around the drawing. */
const PAD = 8;
/** Between two names side by side. */
const APART = 8;
/** How far the arcs stand out. */
const RISE = 96;
const LEAST_RISE = 24;
/** The line of names under the nodes, up to the arcs below it. */
export const NAMES = 32;
/** The height of a node when they stand one under the other. */
const ROW = 28;
/** The same when a name has two lines. */
const HIGH_ROW = 40;
/** From the middle of a node to its name on the right. */
export const TO_NAME = 12;
/** How high the loop of a node that is linked to itself stands on its dot. */
const LOOP = 17;
/** What the dots take over the line. */
const DOTS = 8;

/**
 * Put the nodes in groups, or those with the most links first.
 *
 * @template {{ group: string; links: ReadonlyArray<unknown> }} N
 * @param {ReadonlyArray<N>} nodes
 * @param {"none" | "group" | "degree"} sort
 * @returns {N[]}
 */
export function orderNodes(nodes, sort) {
  if (sort === "degree")
    return [...nodes].sort((a, b) => b.links.length - a.links.length);
  if (sort === "none") return [...nodes];
  const groups = [...new Set(nodes.map(({ group }) => group))];
  return [...nodes].sort(
    (a, b) => groups.indexOf(a.group) - groups.indexOf(b.group),
  );
}

/**
 * Nodes on a line, with the arcs of links over it. With a direction, those
 * that run back are under it, past the names. When the names have no room side
 * by side, the line runs from top to bottom.
 *
 * @param {ReadonlyArray<{ source: number; target: number }>} links By place.
 * @param {import("./arc-geometry.d.ts").ArcOptions} options
 * @returns {import("./arc-geometry.d.ts").ArcLayout}
 */
export function layoutArcs(links, options) {
  const { names, widthOf, directed, width, height } = options;
  const nameWidths = names.map(widthOf);
  const count = names.length;
  const widest = Math.max(0, ...nameWidths);
  const isBack = (/** @type {(typeof links)[number]} */ { source, target }) =>
    directed && target < source;
  const hasBack = links.some(isBack);
  const sides = hasBack && links.some((link) => !isBack(link)) ? 2 : 1;

  const side = Math.max(PAD, Math.ceil(widest / 2));
  const between = count > 1 ? (width - 2 * side) / (count - 1) : 0;
  const isUpright = count > 1 && between < widest + APART;
  // No name takes more than this from the arcs.
  const lines = names.map((name) =>
    isUpright ? breakName(name, width * 0.45, widthOf) : [name],
  );
  const nameRoom = Math.max(0, ...lines.flat().map(widthOf));
  const row = lines.some((all) => all.length > 1) ? HIGH_ROW : ROW;
  const step = isUpright ? row : between;
  const band = isUpright ? Math.ceil(TO_NAME + nameRoom + APART) : NAMES;
  const wanted =
    height > 0 && !isUpright
      ? Math.max(RISE, (height - NAMES - 2 * PAD) / sides)
      : RISE;
  const rise = isUpright
    ? Math.max(LEAST_RISE, Math.min(wanted, (width - band - 2 * PAD) / sides))
    : wanted;

  const first = isUpright ? row / 2 : count > 1 ? side : width / 2;
  const at = (/** @type {number} */ place) => first + place * step;
  const halves = links.map(
    ({ source, target }) => (Math.abs(target - source) * step) / 2,
  );
  const loop = links.some(({ source, target }) => source === target) ? LOOP : 0;
  // All arcs of a side are flattened alike, so a longer one stands higher.
  const highest = (/** @type {boolean} */ back) =>
    Math.max(0, ...halves.filter((_, i) => isBack(links[i]) === back));
  const forth = Math.min(highest(false), rise);
  const back = Math.min(highest(true), rise);
  const line = PAD + Math.max(forth, loop, isUpright ? 0 : DOTS);
  const beyond = back > 0 ? back + PAD : 0;

  return {
    isUpright,
    nameRoom,
    row,
    line,
    ends: [at(0), at(Math.max(0, count - 1))],
    width: isUpright ? Math.ceil(line + band + beyond) : width,
    height: Math.ceil(isUpright ? count * row : line + NAMES + beyond),
    nodes: nameWidths.map((_, i) =>
      isUpright
        ? { x: line, y: at(i), lines: lines[i] }
        : { x: at(i), y: line, lines: lines[i] },
    ),
    paths: links.map((link, i) => {
      const isUnder = isBack(link);
      const flat = isUnder ? back / highest(true) : forth / highest(false);
      return arcPath(at(link.source), at(link.target), {
        base: isUnder ? line + band : line,
        rise: halves[i] * flat,
        isUnder,
        isUpright,
      });
    }),
  };
}

/**
 * @param {number} from
 * @param {number} to
 * @param {{ base: number; rise: number; isUnder: boolean; isUpright: boolean }} options
 */
function arcPath(from, to, { base, rise, isUnder, isUpright }) {
  const point = (/** @type {number} */ along, up = 0) =>
    isUpright
      ? `${round(base - up)},${round(along)}`
      : `${round(along)},${round(base - up)}`;
  if (from === to) {
    // A curve gets to three quarters of its handles.
    const up = (LOOP * 4) / 3;
    return `M${point(from)}C${point(from - 20, up)},${point(from + 20, up)},${point(from)}`;
  }
  const [low, high] = from < to ? [from, to] : [to, from];
  const radius = round((high - low) / 2);
  const radii = isUpright
    ? `${round(rise)},${radius}`
    : `${radius},${round(rise)}`;
  return `M${point(low)}A${radii},0,0,${isUnder === isUpright ? 1 : 0},${point(high)}`;
}

/** @param {number} value */
function round(value) {
  return Math.round(value * 100) / 100;
}
