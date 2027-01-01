// @ts-check
// Histogram geometry: bar heights relative to the fullest bin, and a marker.

/**
 * The ends of a marked range, low to high, with `null` for an open one, or
 * `null` for a marker that is one value or nothing.
 *
 * @param {import("./histogram.d.ts").HistogramMarker | undefined} marker
 * @returns {[low: number | null, high: number | null] | null}
 */
export function markedRange(marker) {
  if (marker === null || typeof marker !== "object") return null;
  const [low, high] = marker.map((end) => (Number.isFinite(end) ? end : null));
  return low !== null && high !== null && low > high
    ? [high, low]
    : [low, high];
}

/**
 * Bar heights for a list of bins, as percentages of the fullest bin, with the
 * position of an optional marker across the binned domain. The bin that holds
 * the marker is flagged. A marker outside the domain is clamped to the nearer
 * end and flags that end bin. A range flags the bins it overlaps, and has a
 * position for each end that isn't open.
 *
 * @param {ReadonlyArray<import("./bin.d.ts").Bin>} bins
 * @param {import("./histogram.d.ts").HistogramMarker} [marker]
 * @returns {import("./histogram.d.ts").HistogramGeometry}
 */
export function getHistogramGeometry(bins, marker) {
  const n = bins.length;
  let max = 0;
  for (let i = 0; i < n; i++) {
    const count = bins[i].count;
    if (count > max) max = count;
  }

  const x0 = n > 0 ? bins[0].x0 : 0;
  const x1 = n > 0 ? bins[n - 1].x1 : 0;
  const span = x1 - x0;
  const [low, high] = markedRange(marker) ?? [null, null];
  // A range of one value is that value.
  const single = low !== null && low === high ? low : marker;
  const hasMarker =
    n > 0 && typeof single === "number" && Number.isFinite(single);
  const ends = hasMarker ? [single] : n > 0 ? [low, high] : [];

  let markedIndex = -1;
  if (hasMarker) {
    const m = /** @type {number} */ (single);
    if (m <= x0) markedIndex = 0;
    else if (m >= x1) markedIndex = n - 1;
    else {
      for (let i = 0; i < n; i++) {
        if (m >= bins[i].x0 && m < bins[i].x1) {
          markedIndex = i;
          break;
        }
      }
    }
  }

  const isRange = !hasMarker && (low !== null || high !== null);

  /** @type {import("./histogram.d.ts").HistogramBar[]} */
  const bars = new Array(n);
  for (let i = 0; i < n; i++) {
    const count = Math.max(bins[i].count, 0);
    bars[i] = {
      bin: bins[i],
      pct: max > 0 ? (count / max) * 100 : 0,
      index: i,
      marked: isRange
        ? (bins[i].x0 < (high ?? Number.POSITIVE_INFINITY) &&
            bins[i].x1 > (low ?? Number.NEGATIVE_INFINITY)) ||
          // A value at an outer end counts in the end bin.
          (i === 0 && high === x0) ||
          (i === n - 1 && low === x1)
        : i === markedIndex,
    };
  }

  return {
    bars,
    domain: [x0, x1],
    markers: ends
      .filter((end) => end !== null)
      .map((end) =>
        span > 0
          ? Math.min(Math.max((Number(end) - x0) / span, 0), 1) * 100
          : 50,
      ),
  };
}
