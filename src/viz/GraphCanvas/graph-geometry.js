// @ts-check

const HEAD = 8;
/** What the count of a folded node takes at its corner. */
const COUNT = { width: 32, height: 20, above: 8 };

/** @typedef {{ x: number; y: number }} Point */

/**
 * A line through its corners that ends in the arrow head, so a thick one
 * doesn't stick out at the tip.
 *
 * @param {ReadonlyArray<Point>} points
 */
export function lineOf(points) {
  const { x, y } = stepBack(points, HEAD - 1);
  return [...points.slice(0, -1), { x, y }]
    .map((point, i) => `${i === 0 ? "M" : "L"}${point.x},${point.y}`)
    .join("");
}

/** @param {ReadonlyArray<Point>} points */
export function headOf(points) {
  const tip = points[points.length - 1];
  const { x, y, right, down } = stepBack(points, HEAD);
  const half = HEAD / 2;
  return `M${tip.x},${tip.y}L${x - down * half},${y + right * half}L${x + down * half},${y - right * half}Z`;
}

/**
 * A place on the last part of a line, which runs along one side.
 * @param {ReadonlyArray<Point>} points
 * @param {number} by
 */
function stepBack(points, by) {
  const tip = points[points.length - 1];
  const before = points[points.length - 2] ?? tip;
  const right = Math.sign(tip.x - before.x);
  const down = right === 0 ? Math.sign(tip.y - before.y) : 0;
  return { x: tip.x - right * by, y: tip.y - down * by, right, down };
}

/**
 * The node at a point, and whether that is on the count at its corner.
 *
 * @param {ReadonlyArray<import("../utils/layout-layered.d.ts").LayeredNode>} nodes
 * @param {number} x
 * @param {number} y
 */
export function nodeAt(nodes, x, y) {
  const counted = nodes.findIndex(
    (node) =>
      node.isFolded &&
      node.hidden > 0 &&
      Math.abs(x - node.x - node.width) <= COUNT.width / 2 &&
      y >= node.y - COUNT.above &&
      y <= node.y - COUNT.above + COUNT.height,
  );
  if (counted >= 0) return { index: counted, isCount: true };
  const index = nodes.findIndex(
    (node) =>
      x >= node.x &&
      x <= node.x + node.width &&
      y >= node.y &&
      y <= node.y + node.height,
  );
  return { index, isCount: false };
}

/**
 * What a key does, as in `TreeChart`: up and down go through all nodes, right
 * goes to what a node leads to, and left folds it or goes back.
 *
 * @param {string} key
 * @param {Pick<import("../utils/layout-layered.d.ts").Layered, "nodes" | "links">} layout
 * @param {number} at
 * @returns {{ to: number } | "fold" | null}
 */
export function graphKey(key, { nodes, links }, at) {
  if (key !== "ArrowRight" && key !== "ArrowLeft") return null;
  const node = nodes[at];
  if (!node) return { to: 0 };
  const isRight = key === "ArrowRight";
  if (isRight ? node.isFolded : !node.isFolded && node.under > 0) return "fold";
  const beside = new Set(
    links.flatMap(({ source, target, isBack }) => {
      if (isBack) return [];
      if (isRight) return source === node.id ? [target] : [];
      return target === node.id ? [source] : [];
    }),
  );
  const to = nodes.findIndex(({ id }) => beside.has(id));
  return { to: to < 0 ? at : to };
}
