// @ts-check
// What a screen reader hears about a radar chart.

/** The words, so an app can translate them. */
export const RADAR_WORDS = {
  /** @param {number} axes @param {number} series */
  size: (axes, series) =>
    `${axes} ${axes === 1 ? "measure" : "measures"}, ${series} series.`,
  /**
   * @param {string} series
   * @param {{ axis: string; value: string }} highest
   * @param {{ axis: string; value: string }} lowest
   */
  series: (series, highest, lowest) =>
    `${series}: highest at ${highest.axis}, ${highest.value}, lowest at ${lowest.axis}, ${lowest.value}.`,
  /** @param {string} series @param {string} value */
  same: (series, value) => `${series}: ${value} for all.`,
  selected: "selected",
};

/**
 * How many axes and series there are, and that with the ends of each series.
 *
 * @param {import("./radar-geometry.d.ts").RadarValues} radar
 * @param {(value: number | null) => string} write
 * @param {import("./describe-radar.d.ts").RadarWords} words
 */
export function describeRadar({ axes, series }, write, words) {
  const size = words.size(axes.length, series.length);
  const sentences = series.flatMap(({ key, values }) => {
    const known = values
      .flatMap((value, i) => (value === null ? [] : [{ axis: axes[i], value }]))
      .sort((a, b) => b.value - a.value);
    if (known.length < 2) return [];
    const [highest, lowest] = [known[0], known[known.length - 1]].map(
      ({ axis, value }) => ({ axis, value: write(value) }),
    );
    return [
      highest.value === lowest.value
        ? words.same(key, highest.value)
        : words.series(key, highest, lowest),
    ];
  });
  return { size, summary: [size, ...sentences].join(" ") };
}
