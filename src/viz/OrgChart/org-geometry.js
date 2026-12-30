// @ts-check

export const CARD_HEIGHT = 52;
/** A card with one line of text. */
export const LOW_CARD_HEIGHT = 36;

/** How far a card in a column is to the right of the one it is under. */
const INDENT = 16;
const ROW_GAP = 8;
const COLUMN_GAP = 24;
const LEVEL_GAP = 40;

/**
 * Cards from the top down, or all in a column where that is wider than its
 * place.
 * @template T
 * @param {ReadonlyArray<import("../utils/fold-tree.d.ts").FoldNode<T>>} nodes
 * @param {import("./org-geometry.d.ts").OrgLayoutOptions} options
 * @returns {import("./org-geometry.d.ts").OrgLayout}
 */
export function layoutOrg(nodes, options) {
  const { cardWidth, cardHeight, room } = options;
  const endOf = (/** @type {{ x: number }[]} */ all) =>
    all.reduce((end, { x }) => Math.max(end, x + cardWidth), 0);
  const levels = placeInLevels(nodes, options);
  const spots =
    endOf(levels) > room
      ? nodes.map(({ depth }, i) => ({
          x: depth * INDENT,
          y: i * (cardHeight + ROW_GAP),
          isInColumn: true,
        }))
      : levels;

  const byId = new Map(nodes.map(({ id }, i) => [id, spots[i]]));
  return {
    width: endOf(spots),
    height: spots.reduce((end, { y }) => Math.max(end, y + cardHeight), 0),
    spots,
    links: nodes.flatMap(({ id, parent }) => {
      const from = parent && byId.get(parent.id);
      const to = byId.get(id);
      if (!from || !to) return [];
      const bottom = from.y + cardHeight;
      const middle = cardWidth / 2 + 0.5;
      const d = to.isInColumn
        ? `M${from.x + INDENT / 2 + 0.5},${bottom}V${to.y + cardHeight / 2 + 0.5}H${to.x}`
        : `M${from.x + middle},${bottom}V${bottom + LEVEL_GAP / 2 + 0.5}H${to.x + middle}V${to.y}`;
      return [{ id, parentId: parent.id, d }];
    }),
  };
}

/**
 * A manager stands over the middle of their reports. With `compact`, reports
 * who lead no one stand in a column under them.
 * @template T
 * @param {ReadonlyArray<import("../utils/fold-tree.d.ts").FoldNode<T>>} nodes
 * @param {import("./org-geometry.d.ts").OrgLayoutOptions} options
 * @returns {import("./org-geometry.d.ts").OrgLayout["spots"]}
 */
function placeInLevels(nodes, { cardWidth, cardHeight, compact }) {
  const isColumn = (/** @type {typeof nodes[number]} */ { children }) =>
    compact &&
    children.length > 0 &&
    children.every(({ count }) => count === 0);

  /** @type {Map<string, { x: number; y: number; isInColumn: boolean }>} */
  const spots = new Map();
  let next = 0;
  for (const node of nodes) {
    const { id, parent, children, depth } = node;
    const above = parent && isColumn(parent) && spots.get(parent.id);
    if (above) {
      const y =
        above.y + (parent.children.indexOf(node) + 1) * (cardHeight + ROW_GAP);
      spots.set(id, { x: above.x + INDENT, y, isInColumn: true });
      continue;
    }
    const y = depth * (cardHeight + LEVEL_GAP);
    spots.set(id, { x: next, y, isInColumn: false });
    if (isColumn(node)) next += INDENT + cardWidth + COLUMN_GAP;
    else if (children.length === 0) next += cardWidth + COLUMN_GAP;
  }

  // From the end, as the place of a manager follows from the reports.
  for (const node of [...nodes].reverse()) {
    if (node.children.length === 0 || isColumn(node)) continue;
    const places = node.children.map(({ id }) => spots.get(id)?.x ?? 0);
    const middle = (places[0] + places[places.length - 1]) / 2;
    // A line straight down looks better than one with a small step.
    const below = places.find((x) => Math.abs(x - middle) <= INDENT);
    const spot = spots.get(node.id);
    if (spot) spot.x = Math.round(below ?? middle);
  }
  return nodes.map(
    ({ id }) => spots.get(id) ?? { x: 0, y: 0, isInColumn: false },
  );
}
