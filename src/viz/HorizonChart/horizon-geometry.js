// @ts-check
import { pathArea } from "../utils/path-area.js";
import { niceDomain } from "../utils/ticks.js";

/**
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./horizon-geometry.d.ts").HorizonOptions<T>} options
 * @returns {import("./horizon-geometry.d.ts").Horizon}
 */
export function readHorizon(rows, { x, y, series, bands, max }) {
  /** @type {Map<string, Array<{ x: number; y: number }>>} */
  const byKey = new Map();
  let timed = false;
  let largest = 0;
  let signed = false;
  rows.forEach((row, index) => {
    const raw = x(row, index);
    const at = Number(raw);
    if (!Number.isFinite(at)) return;
    timed ||= raw instanceof Date;
    const amount = y(row, index);
    const value =
      typeof amount === "number" && Number.isFinite(amount)
        ? amount
        : Number.NaN;
    const key = String(series?.(row, index) ?? "");
    const points = byKey.get(key) ?? [];
    byKey.set(key, points);
    points.push({ x: at, y: value });
    if (value < 0) signed = true;
    if (Math.abs(value) > largest) largest = Math.abs(value);
  });

  const all = [...byKey].map(([key, points]) => {
    points.sort((a, b) => a.x - b.x);
    return {
      key,
      xs: points.map((point) => point.x),
      ys: points.map((point) => point.y),
      at: new Map(points.map((point) => [point.x, point.y])),
    };
  });
  const xs = [...new Set(all.flatMap((entry) => entry.xs))].sort(
    (a, b) => a - b,
  );
  return {
    series: all,
    xs,
    domain: xs.length > 0 ? [xs[0], xs[xs.length - 1]] : [0, 1],
    timed,
    top: max !== undefined && max > 0 ? max : niceDomain(0, largest || 1)[1],
    bands: Math.max(1, Math.floor(bands)),
    signed,
  };
}

/**
 * @param {import("./horizon-geometry.d.ts").HorizonSeries} series
 * @param {{ top: number; bands: number; height: number; map: (x: number) => number }} options
 * @returns {import("./horizon-geometry.d.ts").HorizonBand[]}
 */
export function foldSeries({ xs, ys }, { top, bands, height, map }) {
  const step = top / bands;
  const layers = [];
  for (const sign of [1, -1]) {
    for (let k = 0; k < bands; k++) {
      const points = ys.map((value, i) =>
        Number.isNaN(value)
          ? null
          : {
              x: map(xs[i]),
              y: height - ((sign * value - k * step) / step) * height,
            },
      );
      if (points.some((point) => point && point.y < height))
        layers.push({
          level: sign * (k + 1),
          d: pathArea(points, height, { precision: 1 }),
        });
    }
  }
  return layers;
}
