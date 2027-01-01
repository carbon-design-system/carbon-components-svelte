// @ts-check
// Rows for a chart's data table: one row per x, one column per series.

/**
 * Pivot the visible series into rows keyed by x, in ascending x order. A
 * series with no value at an x leaves that cell `undefined`.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} groups
 * @returns {{ series: Array<string | number>, rows: Array<{ x: number, values: Array<number | undefined> }> }}
 */
export function buildTableRows(groups) {
  const visible = groups.filter((group) => !group.hidden);
  /** @type {Map<number, Array<number | undefined>>} */
  const byX = new Map();
  visible.forEach((group, column) => {
    // What a log axis has no place for is listed too.
    const xs = group.below ? [...group.below.xs, ...group.xs] : group.xs;
    const ys = group.below ? [...group.below.ys, ...group.ys] : group.ys;
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i];
      if (!Number.isFinite(x)) continue;
      let values = byX.get(x);
      if (!values) {
        values = new Array(visible.length).fill(undefined);
        byX.set(x, values);
      }
      values[column] = ys[i];
    }
  });
  return {
    series: visible.map((group) => group.key),
    rows: [...byX.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([x, values]) => ({ x, values })),
  };
}
