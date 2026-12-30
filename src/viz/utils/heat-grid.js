// @ts-check
// Arrange long rows into a grid of colored cells for heatmaps.
import {
  contrastTextColor,
  divergingColor,
  divergingStep,
  sequentialColor,
  sequentialStep,
} from "./color-scale.js";

const DIVERGING = ["red-cyan", "purple-teal"];
/** What the key shows of a ramp. */
const KEY_STEPS = [0, 0.25, 0.5, 0.75, 1];

/**
 * The ends of a ramp for values from `low` to `high`. Where they lie on both
 * sides of zero, a diverging palette gets as much on each side, so its colors
 * tell a gain from a loss.
 *
 * @param {readonly [number, number]} extent
 * @param {import("./heat-grid.d.ts").HeatPalette} palette
 * @returns {readonly [number, number]}
 */
export function rampDomain([low, high], palette) {
  if (!DIVERGING.includes(palette) || low >= 0 || high <= 0) return [low, high];
  const most = Math.max(-low, high);
  return [-most, most];
}

/**
 * How far a value is from the middle of a diverging palette, from -1 to 1.
 * With one value there is no middle to go by, so its sign decides.
 *
 * @param {number} value
 * @param {readonly [number, number]} domain
 */
function divergingPart(value, [low, high]) {
  if (high === low) return Math.sign(value) / 2;
  return Math.min(1, Math.max(-1, (2 * (value - low)) / (high - low) - 1));
}

/**
 * Whether a value has the palest color of a diverging palette, which hardly
 * stands out from the background.
 *
 * @param {number} value
 * @param {readonly [number, number]} domain
 * @param {import("./heat-grid.d.ts").HeatPalette} palette
 */
export function isPale(value, domain, palette) {
  if (!DIVERGING.includes(palette)) return false;
  const step = divergingStep(divergingPart(value, domain));
  return Math.abs(step - divergingStep(0)) <= 1;
}

/**
 * Color and label color for a value on a ramp. A sequential ramp runs from
 * `domain[0]` to `domain[1]`, starting at step 02 so the lowest value still
 * stands out from the background. A diverging ramp is centered on the middle
 * of the domain. Where all values are the same, none is high or low, so they
 * have a color between.
 *
 * @param {number} value
 * @param {readonly [number, number]} domain
 * @param {import("./heat-grid.d.ts").HeatPalette} palette
 * @returns {{ color: string; textColor: string }}
 */
export function heatColor(value, domain, palette) {
  if (DIVERGING.includes(palette)) {
    const t = divergingPart(value, domain);
    return {
      color: divergingColor(
        t,
        /** @type {import("./tokens.d.ts").VizDivergingPalette} */ (palette),
      ),
      textColor: contrastTextColor(divergingStep(t), "diverging"),
    };
  }
  const span = domain[1] - domain[0];
  const t =
    span === 0 ? 0.5 : Math.min(1, Math.max(0, (value - domain[0]) / span));
  const hue = /** @type {import("./tokens.d.ts").VizSequentialHue} */ (palette);
  return {
    color: sequentialColor(t, hue, { minStep: 2 }),
    textColor: contrastTextColor(sequentialStep(t, { minStep: 2 })),
  };
}

/**
 * The key of a ramp: its ends and some colors between, or one of each where
 * all values are the same.
 *
 * @param {readonly [number, number]} domain
 * @param {import("./heat-grid.d.ts").HeatPalette} palette
 * @param {(value: number) => string} write
 * @returns {import("./heat-grid.d.ts").RampKey}
 */
export function rampKey(domain, palette, write) {
  const [low, high] = domain;
  const isFlat = low === high;
  return {
    from: write(low),
    to: isFlat ? "" : write(high),
    steps: (isFlat ? [0] : KEY_STEPS).map((part) => {
      const value = low + (high - low) * part;
      return {
        label: write(value),
        color: heatColor(value, domain, palette).color,
      };
    }),
  };
}

/**
 * Pivot long rows into a grid: one row per `y` key, one column per `x` key,
 * both in first-seen order unless an order is given. Rows that land on the
 * same cell are summed. A cell no value landed on is `null`.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./heat-grid.d.ts").HeatGridOptions<T>} options
 * @returns {import("./heat-grid.d.ts").HeatGrid<T>}
 */
export function buildHeatGrid(rows, options) {
  const { x, y, value, palette = "blue" } = options;

  /** @type {Map<string, number>} */
  const columnIndex = new Map();
  /** @type {Map<string, number>} */
  const rowIndex = new Map();
  for (const key of options.xOrder ?? [])
    columnIndex.set(String(key), columnIndex.size);
  for (const key of options.yOrder ?? [])
    rowIndex.set(String(key), rowIndex.size);

  /** @type {Array<{ r: number; c: number; value: number; data: T[] }>} */
  const filled = [];
  /** @type {Map<string, number>} */
  const cellIndex = new Map();
  for (let i = 0; i < rows.length; i++) {
    const raw = value(rows[i], i);
    // `Number(null)` is 0, which would be a value.
    const amount = raw === null || raw === undefined ? Number.NaN : Number(raw);
    const column = String(x(rows[i], i));
    const row = String(y(rows[i], i));
    if (!columnIndex.has(column)) {
      if (options.xOrder) continue;
      columnIndex.set(column, columnIndex.size);
    }
    if (!rowIndex.has(row)) {
      if (options.yOrder) continue;
      rowIndex.set(row, rowIndex.size);
    }
    if (!Number.isFinite(amount)) continue;
    const r = /** @type {number} */ (rowIndex.get(row));
    const c = /** @type {number} */ (columnIndex.get(column));
    const id = `${r}:${c}`;
    const at = cellIndex.get(id);
    if (at === undefined) {
      cellIndex.set(id, filled.length);
      filled.push({ r, c, value: amount, data: [rows[i]] });
    } else {
      filled[at].value += amount;
      filled[at].data.push(rows[i]);
    }
  }

  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const cell of filled) {
    if (cell.value < min) min = cell.value;
    if (cell.value > max) max = cell.value;
  }
  if (filled.length === 0) {
    min = 0;
    max = 0;
  }
  /** @type {[number, number]} */
  const domain = options.domain
    ? [options.domain[0], options.domain[1]]
    : [...rampDomain([min, max], palette)];

  const columns = [...columnIndex.keys()];
  const grid = [...rowIndex.keys()].map((key, r) => ({
    key,
    index: r,
    /** @type {Array<import("./heat-grid.d.ts").HeatCell<T> | null>} */
    cells: new Array(columns.length).fill(null),
  }));
  for (const cell of filled) {
    grid[cell.r].cells[cell.c] = {
      row: grid[cell.r].key,
      column: columns[cell.c],
      rowIndex: cell.r,
      columnIndex: cell.c,
      value: cell.value,
      data: cell.data,
      ...heatColor(cell.value, domain, palette),
    };
  }

  return { columns, rows: grid, domain };
}
