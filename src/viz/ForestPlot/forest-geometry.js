// @ts-check
// Row geometry for `ForestPlot`: an estimate and its range per row, the
// pooled one below, and the line where there is no effect.

import { scaleLinear } from "../utils/scale-linear.js";
import { logTicks, niceLogDomain, scaleLog } from "../utils/scale-log.js";
import { niceDomain, ticks } from "../utils/ticks.js";

const LARGEST = 14;
const SMALLEST = 6;
const PLAIN = 9;

/** @param {unknown} raw */
function read(raw) {
  const value = raw === null || raw === undefined ? Number.NaN : Number(raw);
  return Number.isFinite(value) ? value : null;
}

/**
 * Whether the range leaves the value of no effect out. Never without a range.
 *
 * @param {{ lo: number | null; hi: number | null }} range
 * @param {number | undefined} nullValue
 */
function isClear({ lo, hi }, nullValue) {
  if (nullValue === undefined) return true;
  return (lo !== null && lo > nullValue) || (hi !== null && hi < nullValue);
}

/**
 * The rows with an estimate. The end of a range that isn't known stays
 * `null`, and one on the wrong side of the estimate moves to it.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./forest-geometry.d.ts").ForestOptions<T>} options
 * @returns {import("./forest-geometry.d.ts").ForestRow<T>[]}
 */
export function readForest(rows, options) {
  const { label, estimate, lo, hi, weight, nullValue } = options;
  /** @type {Map<string, number>} */
  const seen = new Map();
  return rows.flatMap((datum, index) => {
    const value = read(estimate(datum, index));
    if (value === null) return [];
    const low = read(lo(datum, index));
    const high = read(hi(datum, index));
    const range = {
      lo: low === null ? null : Math.min(low, value),
      hi: high === null ? null : Math.max(high, value),
    };
    const name = String(label(datum, index));
    const times = (seen.get(name) ?? 0) + 1;
    seen.set(name, times);
    return [
      {
        key: times === 1 ? name : `${name} ${times}`,
        label: name,
        estimate: value,
        ...range,
        weight: read(weight?.(datum, index)),
        clear: isClear(range, nullValue),
        datum,
        index,
      },
    ];
  });
}

/**
 * Places the rows on one scale that holds every range and the value of no
 * effect. The area of a marker follows its weight.
 *
 * @template T
 * @param {ReadonlyArray<import("./forest-geometry.d.ts").ForestRow<T>>} rows
 * @param {import("./forest-geometry.d.ts").ForestPlace} options
 * @returns {import("./forest-geometry.d.ts").Forest}
 */
export function placeForest(rows, options) {
  const { overall, nullValue, scale, width, rowHeight } = options;
  const values = [...rows, ...(overall ? [overall] : [])]
    .flatMap((row) => [row.lo, row.estimate, row.hi])
    .filter((value) => value !== null);
  if (nullValue !== undefined) values.push(nullValue);
  let min = values.length > 0 ? Math.min(...values) : 0;
  let max = values.length > 0 ? Math.max(...values) : 1;
  const isLog = scale === "log" && min > 0;
  if (min === max) {
    min -= isLog ? min / 2 : 1;
    max += 1;
  }
  // About one tick per 60 pixels.
  const count = Math.max(2, Math.min(5, Math.floor(width / 60)));
  const powers = isLog ? logTicks(...niceLogDomain(min, max)) : [];
  // From tick to tick, as whole powers of ten leave most of the plot empty.
  /** @type {[number, number]} */
  const domain = isLog
    ? [
        Math.max(...powers.filter((tick) => tick <= min)),
        Math.min(...powers.filter((tick) => tick >= max)),
      ]
    : niceDomain(min, max, count);
  const axis = (isLog ? scaleLog : scaleLinear)({ domain, range: [0, width] });
  const heaviest = Math.max(0, ...rows.map((row) => row.weight ?? 0));

  return {
    rows: rows.map((row, i) => ({
      y: (i + 0.5) * rowHeight,
      x: axis.map(row.estimate),
      x0: row.lo === null ? null : axis.map(row.lo),
      x1: row.hi === null ? null : axis.map(row.hi),
      size:
        heaviest > 0
          ? Math.max(
              SMALLEST,
              LARGEST * Math.sqrt(Math.max(0, row.weight ?? 0) / heaviest),
            )
          : PLAIN,
    })),
    overall: overall && {
      x: axis.map(overall.estimate),
      y: (rows.length + 0.5) * rowHeight,
    },
    diamond: overall
      ? diamond(
          [overall.lo, overall.estimate, overall.hi].map((value) =>
            axis.map(value),
          ),
          (rows.length + 0.5) * rowHeight,
        )
      : "",
    isOverallClear: overall !== null && isClear(overall, nullValue),
    nullX: nullValue === undefined ? null : axis.map(nullValue),
    ticks: (isLog
      ? powers.filter((tick) => tick >= domain[0] && tick <= domain[1])
      : ticks(domain[0], domain[1], count)
    ).map((value) => ({ value, x: axis.map(value) })),
    height: (rows.length + (overall ? 1 : 0)) * rowHeight,
  };
}

/**
 * @param {number[]} at
 * @param {number} y
 */
function diamond([x0, x, x1], y) {
  const half = LARGEST / 2;
  return `M${x0},${y}L${x},${y - half}L${x1},${y}L${x},${y + half}Z`;
}
