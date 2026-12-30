// @ts-check
// The blocks of a `TreemapChart`, kept out of the component so a test can
// count how often they are laid out.
import { sumParts } from "../utils/sum-parts.js";
import { squarify } from "../utils/treemap.js";

/** Half of the line between two blocks, and of the wider gap between groups. */
const LINE = 1;
const GAP = 3;

/** Below this, two edges are the same one. */
const NEAR = 1e-6;

/**
 * Tile the groups, then the blocks of each inside it, from the largest to the
 * smallest.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./treemap-geometry.d.ts").TreemapOptions<T>} options
 * @returns {import("./treemap-geometry.d.ts").Treemap<T>}
 */
export function buildTreemap(rows, { value, label, group, width, height }) {
  const { total, groups } = sumParts(rows, { value, label, group });
  const gap = group ? GAP : LINE;
  const boxes = squarify(
    groups.map((entry) => entry.value),
    { x: 0, y: 0, width, height },
  );

  return {
    total,
    blocks: groups.flatMap((entry, g) => {
      const box = boxes[g];
      const cells = squarify(
        entry.parts.map((part) => part.value),
        box,
      );
      return entry.parts.map((part, i) => {
        const cell = cells[i];
        const [x, right] = inset(
          cell.x,
          cell.width,
          box.x,
          box.width,
          width,
          gap,
        );
        const [y, bottom] = inset(
          cell.y,
          cell.height,
          box.y,
          box.height,
          height,
          gap,
        );
        return {
          ...part,
          x,
          y,
          width: Math.max(0, right - x),
          height: Math.max(0, bottom - y),
        };
      });
    }),
  };
}

/**
 * Both ends of a block along one axis, less the lines around it. The map
 * lines up with its title, so its outer edge has none.
 * @param {number} from
 * @param {number} size
 * @param {number} groupFrom
 * @param {number} groupSize
 * @param {number} whole
 * @param {number} gap
 */
function inset(from, size, groupFrom, groupSize, whole, gap) {
  /** @param {number} at @param {number} edge @param {number} groupEdge */
  const room = (at, edge, groupEdge) =>
    Math.abs(at - edge) < NEAR
      ? 0
      : Math.abs(at - groupEdge) < NEAR
        ? gap
        : LINE;
  const to = from + size;
  return [
    from + room(from, 0, groupFrom),
    to - room(to, whole, groupFrom + groupSize),
  ];
}
