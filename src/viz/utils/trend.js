// @ts-check

/**
 * The straight line that fits points best by least squares, and how much of
 * the spread it explains (`r2`, 0 to 1). `null` under three points, or when
 * every x is the same.
 *
 * @param {ReadonlyArray<number>} xs
 * @param {ReadonlyArray<number>} ys
 * @returns {{ slope: number; intercept: number; r2: number; from: number; to: number } | null}
 */
export function fitLine(xs, ys) {
  let n = 0;
  let sx = 0;
  let sy = 0;
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) continue;
    n++;
    sx += xs[i];
    sy += ys[i];
    from = Math.min(from, xs[i]);
    to = Math.max(to, xs[i]);
  }
  if (n < 3 || from === to) return null;
  const mx = sx / n;
  const my = sy / n;
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) continue;
    xx += (xs[i] - mx) ** 2;
    xy += (xs[i] - mx) * (ys[i] - my);
    yy += (ys[i] - my) ** 2;
  }
  const slope = xy / xx;
  return {
    slope,
    intercept: my - slope * mx,
    r2: yy === 0 ? 1 : (xy * xy) / (xx * yy),
    from,
    to,
  };
}
