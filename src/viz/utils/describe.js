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
 * @param {ReadonlyArray<{ key: string | number; hidden?: boolean; xs: ArrayLike<number>; ys: ArrayLike<number> }>} groups
 * @param {{ xLabel: (x: number) => string; yValue: (y: number) => string; ordered?: boolean; words?: Partial<typeof SUMMARY_WORDS>; locale?: string }} options
 *   `ordered`: whether the x values have an order, as time has and names have not.
 * @returns {string}
 */
export function describeChart(
  groups,
  { xLabel, yValue, ordered = true, words, locale },
) {
  const say = { ...SUMMARY_WORDS, ...words };
  const series = groups
    .filter((group) => !group.hidden)
    .map((group) => ({
      name: String(group.key),
      points: Array.from(group.xs, (x, i) => ({ x, y: group.ys[i] })).filter(
        (point) => Number.isFinite(point.y),
      ),
    }))
    .filter((group) => group.points.length > 0);
  if (series.length === 0) return "";
  const out = [];
  const first = series[0].points;
  const count = Math.max(...series.map((group) => group.points.length));
  out.push(
    say.size(
      series.length,
      count,
      xLabel(first[0].x),
      xLabel(first[first.length - 1].x),
      locale,
    ),
  );

  if (series.length === 1) {
    const high = first.reduce((a, b) => (b.y > a.y ? b : a));
    const low = first.reduce((a, b) => (b.y < a.y ? b : a));
    const start = first[0].y;
    const end = first[first.length - 1].y;
    if (ordered)
      out.push(say.change(yValue(start), yValue(end), end / start - 1, locale));
    out.push(say.highest(yValue(high.y), xLabel(high.x)));
    out.push(say.lowest(yValue(low.y), xLabel(low.x)));
    return out.filter(Boolean).join(" ");
  }
  const ends = series.map(({ name, points }) => {
    const end = points[points.length - 1].y;
    return { name, end, part: points[0].y > 0 ? end / points[0].y - 1 : 0 };
  });
  const largest = ends.reduce((a, b) => (b.end > a.end ? b : a));
  out.push(say.largest(largest.name, yValue(largest.end)));
  if (ordered) {
    const most = ends.reduce((a, b) =>
      Math.abs(b.part) > Math.abs(a.part) ? b : a,
    );
    if (Math.abs(most.part) >= 0.005)
      out.push(say.rose(most.name, most.part, locale));
  }
  return out.filter(Boolean).join(" ");
}
