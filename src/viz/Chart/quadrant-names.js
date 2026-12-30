// @ts-check

const INSET = 8;
const LINE = 14;
/** From the top of a line of text to its baseline. */
const ASCENT = 12;
/** How near a name a point counts as covered. */
const NEAR = 6;

/**
 * A place for the name of each quadrant: its outer corner, or the first
 * place in the quadrant that covers fewer points.
 *
 * @param {ReadonlyArray<string>} names
 * @param {import("./quadrant-names.d.ts").QuadrantNameOptions} options
 * @returns {import("./quadrant-names.d.ts").QuadrantName[]}
 */
export function placeQuadrantNames(names, { plot, at, points, widthOf }) {
  return names.flatMap((text, i) => {
    if (!text) return [];
    const isRight = i % 2 === 1;
    const isLow = i > 1;
    const width = widthOf(text);
    const left = (isRight ? Math.max(at.x, plot.x0) : plot.x0) + INSET;
    const right = (isRight ? plot.x1 : Math.min(at.x, plot.x1)) - INSET;
    const top = (isLow ? Math.max(at.y, plot.y0) : plot.y0) + INSET / 2;
    const bottom = (isLow ? plot.y1 : Math.min(at.y, plot.y1)) - INSET / 2;
    const between = Array.from(
      { length: Math.max(0, Math.floor((bottom - top) / LINE) - 2) },
      (_, step) => top + (step + 1) * LINE,
    );
    const rows = [top, ...between.concat(bottom - LINE)];
    const sides = /** @type {Array<["start" | "end", number]>} */ ([
      ["start", left],
      ["end", right],
    ]);
    const places = (isLow ? rows.reverse() : rows).flatMap((y) =>
      (isRight ? [...sides].reverse() : sides).map(([anchor, x]) => {
        const box = {
          x: anchor === "end" ? x - width : x,
          y,
          width,
          height: LINE,
        };
        return { x, y: y + ASCENT, anchor, box, covered: count(points, box) };
      }),
    );
    const best = places.reduce((a, b) => (b.covered < a.covered ? b : a));
    return [
      {
        corner: i,
        text,
        x: best.x,
        y: best.y,
        anchor: best.anchor,
        box: best.box,
        covers: best.covered > 0,
      },
    ];
  });
}

/**
 * @param {ReadonlyArray<{ x: number; y: number }>} points
 * @param {import("./context.d.ts").ChartRect} box
 */
function count(points, { x, y, width, height }) {
  return points.filter(
    (point) =>
      point.x > x - NEAR &&
      point.x < x + width + NEAR &&
      point.y > y - NEAR &&
      point.y < y + height + NEAR,
  ).length;
}
