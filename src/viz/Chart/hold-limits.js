// @ts-check

/**
 * Keeps what a mark says in the chart's description. Only a change is said
 * again, since each one updates the chart.
 *
 * @param {(limit: import("./context.d.ts").ChartLimit) => () => void} describe
 */
export function holdLimits(describe) {
  /** @type {Array<() => void>} */
  let releases = [];
  let held = "[]";
  return {
    /** @param {ReadonlyArray<import("./context.d.ts").ChartLimit>} limits */
    set(limits) {
      const next = JSON.stringify(limits);
      if (next === held) return;
      held = next;
      for (const release of releases) release();
      releases = limits.map((limit) => describe(limit));
    },
  };
}
