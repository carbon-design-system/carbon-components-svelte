// @ts-check
// Dot strip math: values, grid lines, and a marker on a linear or log scale.

/**
 * @param {ReadonlyArray<number>} sorted
 * @returns {[number, number] | null}
 */
function ends(sorted) {
  return sorted.length > 0 ? [sorted[0], sorted[sorted.length - 1]] : null;
}

/**
 * Positions for a strip of dots, as percentages. A value past either end is
 * clamped and flagged, and so is a value of zero or less on a log scale,
 * which has no position there. A domain of one value centers it.
 *
 * @param {import("./dot-strip.d.ts").DotStripInput} input
 * @returns {import("./dot-strip.d.ts").DotStripGeometry}
 */
export function getDotStripGeometry({
  values,
  domain,
  scale = "linear",
  ticks = [],
  marker,
  highlightAbove = Number.POSITIVE_INFINITY,
}) {
  const log = scale === "log";
  /** @param {number | null | undefined} v */
  const placeable = (v) =>
    typeof v === "number" && Number.isFinite(v) && (!log || v > 0);

  // Ascending, so the largest dots are drawn over the crowd below them.
  const sorted = values
    .filter((v) => typeof v === "number" && Number.isFinite(v))
    .map(Number)
    .sort((a, b) => a - b);

  const auto = ends(
    [...sorted, marker]
      .filter(placeable)
      .map(Number)
      .sort((a, b) => a - b),
  );
  const low = placeable(domain?.[0]) ? Number(domain?.[0]) : auto?.[0];
  const high = placeable(domain?.[1]) ? Number(domain?.[1]) : auto?.[1];

  /** @param {number} v */
  const project = (v) => (log ? Math.log(v) : v);

  /**
   * @param {number} v
   * @returns {{ pct: number; outside: boolean }}
   */
  function place(v) {
    if (low === undefined || high === undefined || !placeable(v)) {
      return { pct: 0, outside: true };
    }
    if (v < low) return { pct: 0, outside: true };
    if (v > high) return { pct: 100, outside: true };
    if (low === high) return { pct: 50, outside: false };
    const start = project(low);
    return {
      pct: ((project(v) - start) / (project(high) - start)) * 100,
      outside: false,
    };
  }

  const mark = typeof marker === "number" ? place(marker) : null;

  return {
    dots: sorted.map((value, id) => ({
      id,
      ...place(value),
      highlighted: value > highlightAbove,
    })),
    ticks: [...new Set(ticks)]
      .map((value) => ({ value, ...place(value) }))
      .filter((tick) => !tick.outside)
      .map(({ value, pct }) => ({ value, pct })),
    markerPct: mark && !mark.outside ? mark.pct : null,
    extent: ends(sorted),
  };
}
