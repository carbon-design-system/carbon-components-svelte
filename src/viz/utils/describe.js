// @ts-check
// A chart in two or three sentences: what a sighted reader takes in at once.
import { formatPercent } from "./format-compact.js";

/** @param {number} part @param {string} [locale] */
const moved = (part, locale) =>
  `${part > 0 ? "up" : "down"} ${formatPercent(Math.abs(part), { locale, digits: 0 })}`;

/** The words, so an app can translate them. */
export const SUMMARY_WORDS = {
  /** @param {number} series @param {number} points @param {string} from @param {string} to @param {string} [locale] */
  size: (series, points, from, to, locale) =>
    `${series > 1 ? `${series.toLocaleString(locale)} series, ` : ""}${points.toLocaleString(locale)} points, ${from} to ${to}.`,
  /** @param {string} from @param {string} to @param {number} part @param {string} [locale] */
  change: (from, to, part, locale) =>
    `From ${from} to ${to}${Number.isFinite(part) && Math.abs(part) >= 0.005 ? `, ${moved(part, locale)}` : ""}.`,
  /** @param {string} value @param {string} at */
  highest: (value, at) => `Highest: ${value}, ${at}.`,
  /** @param {string} value @param {string} at */
  lowest: (value, at) => `Lowest: ${value}, ${at}.`,
  /** @param {string} name @param {string} value */
  largest: (name, value) => `Largest at the end: ${name}, ${value}.`,
  /** @param {string} name @param {number} part @param {string} [locale] */
  rose: (name, part, locale) =>
    `Changed most: ${name}, ${moved(part, locale)}.`,
  /** @param {string} name @param {string} from @param {string | undefined} to */
  limit: (name, from, to) =>
    `${name}: ${to === undefined ? from : `${from} to ${to}`}.`,
};

const NOTHING = () => "";

/**
 * Words that say `sentences` after the size of the chart, in place of what
 * `describeChart` finds in its series.
 * @param {import("./describe.d.ts").SummaryWords} say
 * @param {ReadonlyArray<string | false>} sentences
 * @returns {import("./describe.d.ts").SummaryWords}
 */
export function replaceSummary(say, sentences) {
  return {
    size: (...args) =>
      [say.size(...args), ...sentences].filter(Boolean).join(" "),
    change: NOTHING,
    highest: NOTHING,
    lowest: NOTHING,
    largest: NOTHING,
    rose: NOTHING,
    limit: say.limit,
  };
}

/**
 * @param {ReadonlyArray<{ key: string | number; hidden?: boolean; ghost?: string | number; axis?: "y" | "y2"; xs: ArrayLike<number>; ys: ArrayLike<number> }>} groups
 * @param {{ xLabel: (x: number) => string; yValue: (y: number) => string; ordered?: boolean; shareAt?: ((x: number) => Map<string | number, string>) | null; words?: Partial<typeof SUMMARY_WORDS>; locale?: string }} options
 *   A `ghost`, as a prior period, is no series of its own.
 *   `ordered`: whether the x values have an order, as time has and names have not.
 * @returns {string}
 */
export function describeChart(
  groups,
  { xLabel, yValue, ordered = true, shareAt, words, locale },
) {
  const say = { ...SUMMARY_WORDS, ...words };
  const series = groups
    .filter((group) => !group.hidden && group.ghost === undefined)
    .map((group) => ({
      key: group.key,
      name: String(group.key),
      axis: group.axis,
      points: Array.from(group.xs, (x, i) => ({ x, y: group.ys[i] })).filter(
        (point) => Number.isFinite(point.y),
      ),
    }))
    .filter((group) => group.points.length > 0)
    .map((group) => ({
      ...group,
      start: group.points[0],
      end: group.points[group.points.length - 1],
    }));
  if (series.length === 0) return "";
  const out = [];
  const count = Math.max(...series.map((group) => group.points.length));
  const from = Math.min(...series.map(({ start }) => start.x));
  const to = Math.max(...series.map(({ end }) => end.x));
  out.push(say.size(series.length, count, xLabel(from), xLabel(to), locale));

  if (series.length === 1) {
    const [{ points, start, end }] = series;
    const high = points.reduce((a, b) => (b.y > a.y ? b : a));
    const low = points.reduce((a, b) => (b.y < a.y ? b : a));
    if (ordered) {
      const part = start.y > 0 ? end.y / start.y - 1 : Number.NaN;
      out.push(say.change(yValue(start.y), yValue(end.y), part, locale));
    }
    out.push(say.highest(yValue(high.y), xLabel(high.x)));
    out.push(say.lowest(yValue(low.y), xLabel(low.x)));
    return out.filter(Boolean).join(" ");
  }
  // Another axis has another unit, and a series that stops early has no value
  // to set beside the last ones.
  const ends = series.filter(({ axis, end }) => axis !== "y2" && end.x === to);
  if (ends.length > 1) {
    const largest = ends.reduce((a, b) => (b.end.y > a.end.y ? b : a));
    const share = shareAt?.(to).get(largest.key);
    out.push(say.largest(largest.name, share ?? yValue(largest.end.y)));
  }
  const spans = ends.filter(({ start }) => start.x === from);
  // The change of an amount doesn't belong beside a share.
  if (
    ordered &&
    !shareAt &&
    spans.length > 1 &&
    spans.every(({ start }) => start.y > 0)
  ) {
    const most = spans
      .map(({ name, start, end }) => ({ name, part: end.y / start.y - 1 }))
      .reduce((a, b) => (Math.abs(b.part) > Math.abs(a.part) ? b : a));
    if (Math.abs(most.part) >= 0.005)
      out.push(say.rose(most.name, most.part, locale));
  }
  return out.filter(Boolean).join(" ");
}
