// @vitest-environment node
import { getStickyParents } from "../../src/utils/tree-sticky-parents.js";
import { createTreeVirtualIndex } from "../../src/utils/tree-virtual-index.js";

type Node = { id: number; nodes?: Node[] };

const HEIGHT = 32;

/** Branches and leaves at every depth down to `levels`. */
function buildTree(levels: number) {
  const ids = new Set<number>();
  const make = (depth: number, index: number): Node => {
    const id = ids.size;
    ids.add(id);
    if (depth === levels || index % 3 === 1) return { id };
    return {
      id,
      nodes: [0, 1, 2].map((child) => make(depth + 1, child)),
    };
  };
  const nodes = [0, 1, 2, 3].map((index) => make(1, index));
  return createTreeVirtualIndex(nodes, ids);
}

it.each([1, 3, 5])(
  "keeps or counts every parent of the first row, with up to %i parents",
  (max) => {
    const index = buildTree(6);
    for (let top = 0; top < index.totalCount * HEIGHT; top += 8) {
      const sticky = getStickyParents({
        getPathAt: index.getPathAt,
        scrollTop: top,
        itemHeight: HEIGHT,
        max,
      });
      expect(sticky.lines).toBe(
        sticky.rows.length + (sticky.hidden > 0 ? 1 : 0),
      );
      expect(sticky.rows.length).toBeLessThanOrEqual(max);
      if (top === 0) continue;

      const first = Math.ceil(top / HEIGHT) + sticky.lines;
      const parents = index
        .getPathAt(first)
        .slice(0, -1)
        .map((row) => row.node.id);
      const kept = sticky.rows.map((row) => row.node.id);
      const near = parents.slice(sticky.hidden);
      expect(kept.slice(0, near.length)).toEqual(near);
    }
  },
);

it("keeps nothing at the top, or past the end", () => {
  const { getPathAt, totalCount } = buildTree(3);
  for (const scrollTop of [0, totalCount * HEIGHT]) {
    expect(
      getStickyParents({ getPathAt, scrollTop, itemHeight: HEIGHT, max: 3 }),
    ).toEqual({ rows: [], hidden: 0, lines: 0 });
  }
});
