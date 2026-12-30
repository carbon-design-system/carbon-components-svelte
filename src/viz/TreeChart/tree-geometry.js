// @ts-check
import { fitLabel } from "../Chart/label-layout.js";

/** The height of a name. */
export const LINE = 28;
/** Names on lines lower than this touch. */
const LEAST_LINE = 18;

/** From a name to its dot. */
const TO_DOT = 8;
export const DOT = 3.5;
/** From the middle of a dot to the count after it. */
export const TO_COUNT = 8;

/** Between the names of two levels. */
const LEAST_GAP = 40;
const MOST_GAP = 96;
/** The upright line is this far before the names, and stops before them. */
const TO_LINE = 20;
const TO_NAME = 8;
/** A longer name is cut, as its column is as wide as the longest. */
const WIDEST = 240;

/**
 * Each level is a column of names, with square lines between the columns.
 * @template T
 * @param {ReadonlyArray<import("../utils/fold-tree.d.ts").FoldNode<T>>} nodes
 * @param {import("./tree-geometry.d.ts").TreeLayoutOptions<T>} options
 * @returns {import("./tree-geometry.d.ts").TreeLayout}
 */
export function layoutTree(nodes, options) {
  const { nameOf, widthOf, room, height, isAligned } = options;
  const depth = nodes.reduce((most, node) => Math.max(most, node.depth), 0);
  const cells = nodes.map((node) => {
    const name = fitLabel(nameOf(node), WIDEST, widthOf);
    return {
      name,
      width: Math.ceil(widthOf(name)),
      column: isAligned && node.count === 0 ? depth : node.depth,
    };
  });

  /** Where the names and dots of a column end, from its start. */
  const ends = Array.from({ length: depth + 1 }, () => 0);
  /** How far a count goes past that. */
  const tails = Array.from({ length: depth + 1 }, () => 0);
  nodes.forEach((node, i) => {
    const { width, column } = cells[i];
    const end = node.count > 0 ? width + TO_DOT + 2 * DOT : width;
    ends[column] = Math.max(ends[column], end);
    if (!node.isFolded) return;
    const count = Math.ceil(widthOf(String(node.count))) + TO_COUNT - DOT;
    // Before a next column, the count has the room up to the upright line.
    const free = column < depth ? LEAST_GAP - TO_LINE - TO_COUNT / 2 : 0;
    tails[column] = Math.max(tails[column], count - free);
  });
  const taken = [...ends, ...tails].reduce((sum, width) => sum + width, 0);
  const spare = depth > 0 ? Math.floor((room - taken) / depth) : 0;
  const gap = Math.min(MOST_GAP, Math.max(LEAST_GAP, spare));
  /** @type {number[]} */
  const starts = [];
  let width = -gap;
  for (const [column, end] of ends.entries()) {
    starts.push(width + gap);
    width += gap + end + tails[column];
  }

  // What has nothing below it takes a line. The others are in the middle of
  // what they have below.
  const last = nodes.filter((node) => node.children.length === 0);
  const line = Math.max(LEAST_LINE, height ? height / last.length : LINE);
  const lines = new Map(last.map((node, i) => [node.id, i + 0.5]));
  for (const { id, children } of [...nodes].reverse()) {
    if (children.length === 0) continue;
    const from = lines.get(children[0].id) ?? 0;
    const to = lines.get(children[children.length - 1].id) ?? 0;
    lines.set(id, (from + to) / 2);
  }

  /** @type {Map<string, import("./tree-geometry.d.ts").TreeSpot>} */
  const spots = new Map();
  nodes.forEach(({ id }, i) => {
    const { name, width: nameWidth, column } = cells[i];
    const x = starts[column];
    spots.set(id, {
      name,
      width: nameWidth,
      x,
      y: Math.floor((lines.get(id) ?? 0) * line) + 0.5,
      dot: x + ends[column] - DOT,
    });
  });
  return {
    width: Math.max(1, width),
    height: Math.round(Math.max(1, last.length) * line),
    spots: [...spots.values()],
    links: nodes.flatMap(({ id, parent, depth: column }) => {
      const from = parent && spots.get(parent.id);
      const to = spots.get(id);
      if (!from || !to) return [];
      const upright = starts[column] - TO_LINE + 0.5;
      const d = `M${from.dot + DOT},${from.y}H${upright}V${to.y}H${to.x - TO_NAME}`;
      return [{ id, d }];
    }),
  };
}
