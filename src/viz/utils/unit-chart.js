// @ts-check
// Unit chart math: one square per item, as one path per kind of square.

const GROUP = 10;

const SIZES = {
  sm: { square: 4, gap: 2 },
  md: { square: 8, gap: 2 },
  lg: { square: 12, gap: 3 },
};

/**
 * A whole number of items, 0 for anything that isn't one.
 *
 * @param {number | boolean | null | undefined} value
 * @returns {number}
 */
export function toCount(value) {
  const count = Math.floor(Number(value));
  return Number.isFinite(count) && count > 0 ? count : 0;
}

/**
 * The distance from the first square to the one at `index`.
 *
 * @param {number} index
 * @param {import("./unit-chart.d.ts").UnitSize} size
 * @param {boolean} grouped
 * @returns {number}
 */
function offset(index, size, grouped) {
  const { square, gap } = SIZES[size];
  return (
    index * (square + gap) + (grouped ? Math.floor(index / GROUP) * gap : 0)
  );
}

/**
 * The width of a row of `columns` squares, in pixels.
 *
 * @param {number} columns
 * @param {import("./unit-chart.d.ts").UnitSize} [size]
 * @param {boolean} [grouped]
 * @returns {number}
 */
export function getRowWidth(columns, size = "md", grouped = false) {
  return columns > 0
    ? offset(columns - 1, size, grouped) + SIZES[size].square
    : 0;
}

/**
 * The most squares that fit in `width` pixels, at least one.
 *
 * @param {number} width
 * @param {import("./unit-chart.d.ts").UnitSize} [size]
 * @param {boolean} [grouped]
 * @returns {number}
 */
export function fitColumns(width, size = "md", grouped = false) {
  const { square, gap } = SIZES[size];
  let columns = Math.max(1, Math.floor((width + gap) / (square + gap)));
  while (columns > 1 && getRowWidth(columns, size, grouped) > width) columns--;
  return columns;
}

/**
 * One path for each kind of square: usual or beyond it, solid or hollow, and
 * the places left empty when there are fewer than usual.
 *
 * @param {import("./unit-chart.d.ts").UnitChartInput} input
 * @returns {import("./unit-chart.d.ts").UnitChartGeometry}
 */
export function getUnitChartGeometry({
  value,
  usual,
  hollow = false,
  columns,
  size = "md",
  grouped = false,
}) {
  const { square } = SIZES[size];
  const count = toCount(value);
  const expected = typeof usual === "number" ? toCount(usual) : count;
  const total = Math.max(count, expected);
  const solid = hollow === true ? 0 : Math.max(0, count - toCount(hollow));
  const perRow = Math.max(1, toCount(columns));

  /**
   * @param {number} from
   * @param {number} to
   * @param {boolean} outline
   * @returns {string}
   */
  function draw(from, to, outline) {
    const inner = square - 2;
    // Wound the other way, so the middle stays open.
    const hole = outline ? `m1 1v${inner}h${inner}v-${inner}z` : "";
    const shape = `h${square}v${square}h-${square}z${hole}`;
    let d = "";
    for (let i = from; i < to; i++) {
      const x = offset(i % perRow, size, grouped);
      const y = offset(Math.floor(i / perRow), size, grouped);
      d += `M${x} ${y}${shape}`;
    }
    return d;
  }

  return {
    width: getRowWidth(Math.min(total, perRow), size, grouped),
    height: getRowWidth(Math.ceil(total / perRow), size, grouped),
    paths: [
      {
        kind: "usual",
        hollow: false,
        d: draw(0, Math.min(solid, expected), false),
      },
      { kind: "beyond", hollow: false, d: draw(expected, solid, false) },
      {
        kind: "usual",
        hollow: true,
        d: draw(solid, Math.min(count, expected), true),
      },
      {
        kind: "beyond",
        hollow: true,
        d: draw(Math.max(solid, expected), count, true),
      },
      { kind: "missing", hollow: true, d: draw(count, expected, true) },
    ].filter((path) => path.d !== ""),
  };
}
