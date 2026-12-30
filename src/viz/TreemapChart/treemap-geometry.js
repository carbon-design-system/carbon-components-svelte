// @ts-check
// The blocks of a `TreemapChart`, kept out of the component so a test can
// count how often they are laid out.
import { squarify } from "../utils/treemap.js";

/** Half of the line between two blocks, and of the wider gap between groups. */
const LINE = 1;
const GAP = 3;

/** Below this, two edges are the same one. */
const NEAR = 1e-6;

/**
 * Sum `rows` by label, tile the groups, then tile each group's blocks inside
 * it. Groups, and the blocks of each, go from the largest to the smallest. A
 * value of zero or less has no area, so it is left out.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./treemap-geometry.d.ts").TreemapOptions<T>} options
 * @returns {import("./treemap-geometry.d.ts").Treemap<T>}
 */
export function buildTreemap(rows, { value, label, group, width, height }) {
  /** @type {Map<string, Map<string, { value: number; rows: T[] }>>} */
  const tree = new Map();
  let total = 0;
  for (const [i, row] of rows.entries()) {
    const amount = Number(value(row, i));
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const name = String(label(row, i));
    const key = group ? String(group(row, i) ?? "") : name;
    const parts = tree.get(key) ?? new Map();
    tree.set(key, parts);
    const part = parts.get(name) ?? { value: 0, rows: [] };
    parts.set(name, part);
    part.value += amount;
    part.rows.push(row);
    total += amount;
  }

  const groups = [...tree]
    .map(([key, parts]) => ({
      key,
      parts: [...parts].sort(([, a], [, b]) => b.value - a.value),
      value: [...parts.values()].reduce((sum, part) => sum + part.value, 0),
    }))
    .sort((a, b) => b.value - a.value);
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
        entry.parts.map(([, part]) => part.value),
        box,
      );
      return entry.parts.map(([name, part], i) => {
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
          id: group && entry.key !== "" ? `${entry.key}/${name}` : name,
          label: name,
          group: group && entry.key !== "" ? entry.key : null,
          value: part.value,
          share: part.value / total,
          rows: part.rows,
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
