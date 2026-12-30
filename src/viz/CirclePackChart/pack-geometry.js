// @ts-check
// The circles of a `CirclePackChart`, and the rings around its groups.
import { packCircles } from "../utils/pack-circles.js";
import { sumParts } from "../utils/sum-parts.js";

/** Between two circles, and between a ring and what is next to it. */
const GAP = 3;
const RING_GAP = 6;

/**
 * The area of a circle follows its value. The gaps are in pixels, so the
 * circles are packed twice: once to learn how much smaller they get drawn.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./pack-geometry.d.ts").PackOptions<T>} options
 * @returns {import("./pack-geometry.d.ts").Pack<T>}
 */
export function buildPack(rows, { value, label, group, side }) {
  const { total, groups } = sumParts(rows, {
    value,
    label,
    group,
    isLoose: true,
  });
  if (total === 0) return { total, rings: [], circles: [] };

  const radii = groups.map((entry) =>
    entry.parts.map((part) => Math.sqrt(part.value)),
  );
  /** @param {number} pixel The size of a pixel, in units of the radii. */
  const arrange = (pixel) => {
    const inner = radii.map((list) =>
      packCircles(list, { padding: GAP * pixel }),
    );
    const outer = packCircles(
      inner.map((packing) => packing.radius + (group ? RING_GAP * pixel : 0)),
      { padding: RING_GAP * pixel },
    );
    return { inner, outer };
  };
  const { inner, outer } = arrange((2 * arrange(0).outer.radius) / side);
  // Half a pixel in, so no ring is cut at the edge.
  const scale = (side / 2 - 0.5) / outer.radius;
  const middle = side / 2;

  return {
    total,
    rings: group
      ? groups.flatMap(({ key }, g) => {
          const { x, y, r } = outer.circles[g];
          return key === null
            ? []
            : [
                {
                  key,
                  cx: middle + x * scale,
                  cy: middle + y * scale,
                  r: r * scale,
                },
              ];
        })
      : [],
    circles: groups.flatMap(({ parts }, g) =>
      parts.map((part, i) => {
        const at = outer.circles[g];
        const { x, y, r } = inner[g].circles[i];
        return {
          ...part,
          cx: middle + (at.x + x) * scale,
          cy: middle + (at.y + y) * scale,
          r: r * scale,
        };
      }),
    ),
  };
}
