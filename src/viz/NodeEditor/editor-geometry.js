// @ts-check

import { layoutLayered } from "../utils/layout-layered.js";

/** @typedef {import("./route-links.d.ts").EditorBox} EditorBox */
/** @typedef {import("./route-links.d.ts").Point} Point */
/** @typedef {import("./editor-geometry.d.ts").Spot} Spot */

/** How near a press has to be to a port or a line, on the stage. */
const NEAR_PORT = 12;
const NEAR_LINE = 8;
/** Between two ranks when they are arranged, and what a name has beside it. */
const GAP = 64;
const BESIDE = 40;
const BELOW = 24;
/** The least distance of two dots, on the stage. */
const DOTS = 12;

/**
 * From left to right, and from top to bottom where they start together.
 * @template {Point} T
 * @param {ReadonlyArray<T>} boxes
 * @param {boolean} isVertical
 * @returns {T[]}
 */
export function sortBoxes(boxes, isVertical) {
  return [...boxes].sort((a, b) =>
    isVertical ? a.y - b.y || a.x - b.x : a.x - b.x || a.y - b.y,
  );
}

/**
 * @param {number} value
 * @param {number} step 0 for none.
 */
export function snapTo(value, step) {
  return step > 0 ? Math.round(value / step) * step : value;
}

/**
 * What all of the drawing takes, with room around it.
 *
 * @param {ReadonlyArray<Point & { width: number; height: number }>} boxes
 * @param {ReadonlyArray<ReadonlyArray<Point>>} lines
 * @param {number} pad
 */
export function boundsOf(boxes, lines, pad) {
  const corners = [
    ...boxes.flatMap(({ x, y, width, height }) => [
      { x, y },
      { x: x + width, y: y + height },
    ]),
    ...lines.flat(),
  ];
  if (corners.length === 0) return { x: 0, y: 0, width: 1, height: 1 };
  let [left, top, right, bottom] = [
    corners[0].x,
    corners[0].y,
    corners[0].x,
    corners[0].y,
  ];
  for (const { x, y } of corners) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  return {
    x: left - pad,
    y: top - pad,
    width: right - left + 2 * pad,
    height: bottom - top + 2 * pad,
  };
}

/**
 * The node at a point. The last one is on top.
 *
 * @param {ReadonlyArray<EditorBox>} boxes
 * @param {Point} point
 */
export function boxAt(boxes, point) {
  return [...boxes].reverse().find((box) => isIn(box, point));
}

/**
 * @param {Point & { width: number; height: number }} box
 * @param {Point} point
 */
export function isIn(box, { x, y }) {
  return (
    x >= box.x &&
    x <= box.x + box.width &&
    y >= box.y &&
    y <= box.y + box.height
  );
}

/**
 * The port nearest to a point, if one is near.
 *
 * @template {{ end: Point }} T
 * @param {ReadonlyArray<T>} ports
 * @param {Point} point
 * @param {number} scale
 * @returns {T | undefined}
 */
export function portAt(ports, { x, y }, scale) {
  let nearest;
  let least = NEAR_PORT / Math.min(1, scale);
  for (const port of ports) {
    const far = Math.hypot(port.end.x - x, port.end.y - y);
    if (far > least) continue;
    least = far;
    nearest = port;
  }
  return nearest;
}

/**
 * The line at a point.
 *
 * @template {{ points: ReadonlyArray<Point> }} T
 * @param {ReadonlyArray<T>} lines
 * @param {Point} point
 * @param {number} scale
 * @returns {T | undefined}
 */
export function lineAt(lines, { x, y }, scale) {
  let nearest;
  let least = NEAR_LINE / scale;
  for (const line of lines) {
    const far = Math.min(
      ...line.points.slice(1).map((end, i) => {
        const start = line.points[i];
        return Math.hypot(
          Math.max(
            Math.min(start.x, end.x) - x,
            x - Math.max(start.x, end.x),
            0,
          ),
          Math.max(
            Math.min(start.y, end.y) - y,
            y - Math.max(start.y, end.y),
            0,
          ),
        );
      }),
    );
    if (far >= least) continue;
    least = far;
    nearest = line;
  }
  return nearest;
}

/**
 * @param {Point} a
 * @param {Point} b
 */
export function areaOf(a, b) {
  const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
  return { x, y, width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

/**
 * @param {{ x: number; y: number; width: number; height: number }} a
 * @param {{ x: number; y: number; width: number; height: number }} b
 */
export function isOver(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * The first free place for a node, from one on down.
 *
 * @param {Point} place
 * @param {{ width: number; height: number }} size
 * @param {ReadonlyArray<EditorBox>} boxes
 * @param {number} snap
 */
export function findPlace(place, size, boxes, snap) {
  const own = { x: snapTo(place.x, snap), y: snapTo(place.y, snap), ...size };
  for (const _ of boxes) {
    const taken = boxes.find((box) => isOver(own, box));
    if (!taken) break;
    own.y = snapTo(taken.y + taken.height + BELOW, snap);
  }
  return { x: own.x, y: own.y };
}

/**
 * A place for each node, in ranks.
 *
 * @param {ReadonlyArray<string>} ids
 * @param {ReadonlyArray<{ source: string; target: string }>} links
 * @param {import("./editor-geometry.d.ts").ArrangeOptions} options
 * @returns {Map<string, Point>}
 */
export function arrange(ids, links, options) {
  const { isVertical, nodeWidth, nodeHeight, snap, nameWidth = 0 } = options;
  const { x: left, y: top } = options.origin ?? { x: 0, y: 0 };
  const pairs = new Map(
    links.map((link) => [JSON.stringify([link.source, link.target]), link]),
  );
  const { nodes } = layoutLayered(
    ids.map((id) => ({ id })),
    [...pairs.values()],
    {
      isVertical,
      nodeWidth,
      nodeHeight,
      gap: isVertical ? GAP : Math.max(GAP, nameWidth + BESIDE),
    },
  );
  return new Map(
    nodes.map(({ id, x, y }) => [
      id,
      { x: snapTo(left + x, snap), y: snapTo(top + y, snap) },
    ]),
  );
}

/**
 * Where a key goes: up and down through all nodes, and left and right along
 * the links, which are stops too. On a link, up and down go to the others of
 * the node it comes from.
 *
 * @param {string} key
 * @param {ReadonlyArray<string>} nodes In their order.
 * @param {ReadonlyArray<{ id: string; source: string; target: string }>} links
 * @param {Spot | null} at
 * @returns {Spot | null} Or `null` for another key.
 */
export function goByKey(key, nodes, links, at) {
  if (key === "Home") return nodeSpot(nodes[0]);
  if (key === "End") return nodeSpot(nodes[nodes.length - 1]);
  if (!key.startsWith("Arrow")) return null;
  if (!at) return nodeSpot(nodes[0]);
  const isForward = key === "ArrowDown" || key === "ArrowRight";
  const isAlong = key === "ArrowLeft" || key === "ArrowRight";
  if (at.kind === "link") {
    const link = links.find(({ id }) => id === at.id);
    if (!link) return nodeSpot(nodes[0]);
    if (isAlong) return nodeSpot(isForward ? link.target : link.source);
    const beside = links.filter(({ source }) => source === link.source);
    const next = beside[beside.indexOf(link) + (isForward ? 1 : -1)] ?? link;
    return { kind: "link", id: next.id };
  }
  if (isAlong) {
    const link = links.find(
      ({ source, target }) => (isForward ? source : target) === at.id,
    );
    return link ? { kind: "link", id: link.id } : at;
  }
  const next = nodes.indexOf(at.id) + (isForward ? 1 : -1);
  return nodeSpot(nodes[Math.min(nodes.length - 1, Math.max(0, next))]);
}

/**
 * @param {string | undefined} id
 * @returns {Spot | null}
 */
function nodeSpot(id) {
  return id === undefined ? null : { kind: "node", id };
}

/**
 * The distance of the dots at a scale, so they never run together.
 *
 * @param {number} grid
 * @param {number} scale
 */
export function dotsAt(grid, scale) {
  let size = grid * scale;
  while (size < DOTS) size *= 2;
  return size;
}
