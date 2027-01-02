// @ts-check
// A chart in two or three sentences: what a sighted reader takes in at once.
import { formatPercent } from "./format-compact.js";

/** @param {number} part @param {string} [locale] */
const moved = (part, locale) =>
  `${part > 0 ? "up" : "down"} ${formatPercent(Math.abs(part), { locale, digits: 0 })}`;

/** @param {number} count @param {string} [locale] */
const pointCount = (count, locale) =>
  `${count.toLocaleString(locale)} ${count === 1 ? "point" : "points"}`;

/** @param {number} count @param {string} [locale] */
const seriesCount = (count, locale) =>
  count > 1 ? `${count.toLocaleString(locale)} series, ` : "";

/** @param {string} from @param {string} to */
const span = (from, to) => (from === to ? from : `${from} to ${to}`);

/** @param {string} value @param {string} at @param {string} [series] */
const place = (value, at, series) =>
  [value, series, at].filter((part) => part !== undefined).join(", ");

/** The words, so an app can translate them. */
export const SUMMARY_WORDS = {
  /** @param {number} series @param {number} points @param {string} from @param {string} to @param {string} [locale] */
  size: (series, points, from, to, locale) =>
    `${seriesCount(series, locale)}${pointCount(points, locale)}, ${span(from, to)}.`,
  /** @param {string} value @param {string} at @param {string} [locale] */
  one: (value, at, locale) => `${pointCount(1, locale)}, ${at}: ${value}.`,
  /** @param {string} value */
  same: (value) => `All ${value}.`,
  /** @param {string} from @param {string} to @param {number} part @param {string} [locale] */
  change: (from, to, part, locale) =>
    `From ${from} to ${to}${Number.isFinite(part) && Math.abs(part) >= 0.005 ? `, ${moved(part, locale)}` : ""}.`,
  /** @param {string} value @param {string} at @param {string} [series] */
  highest: (value, at, series) => `Highest: ${place(value, at, series)}.`,
  /** @param {string} value @param {string} at @param {string} [series] */
  lowest: (value, at, series) => `Lowest: ${place(value, at, series)}.`,
  /** @param {string} name @param {string} value */
  largest: (name, value) => `Largest at the end: ${name}, ${value}.`,
  /** @param {string} name @param {number} part @param {string} [locale] */
  rose: (name, part, locale) =>
    `Changed most: ${name}, ${moved(part, locale)}.`,
  /** @param {string} name @param {string} from @param {string} to */
  alone: (name, from, to) => `${name}: from ${from} to ${to}.`,
  /** @param {number} series @param {number} points @param {string} [locale] */
  points: (series, points, locale) =>
    `${seriesCount(series, locale)}${pointCount(points, locale)}.`,
  /** @param {string} name @param {string} from @param {string} to */
  range: (name, from, to) => `${name}: ${span(from, to)}.`,
  /** @param {string} name @param {string} from @param {string | undefined} to */
  limit: (name, from, to) =>
    name === from && to === undefined
      ? `${name}.`
      : `${name}: ${to === undefined ? from : `${from} to ${to}`}.`,
};

const NOTHING = () => "";

/**
 * Words that say `sentences` after the size of the chart, in place of what
 * `describeChart` finds in its series.
 * @param {import("./describe.d.ts").SummaryWords} say
 * @param {ReadonlyArray<string | false>} sentences
 * @returns {import("./describe.d.ts").ReplacedWords}
 */
export function replaceSummary(say, sentences) {
  return {
    size: (...args) =>
      [say.size(...args), ...sentences].filter(Boolean).join(" "),
    same: NOTHING,
    change: NOTHING,
    highest: NOTHING,
    lowest: NOTHING,
    largest: NOTHING,
    rose: NOTHING,
    alone: NOTHING,
    points: NOTHING,
    range: NOTHING,
    limit: say.limit,
  };
}

/**
 * The highest and the lowest value of names, which have no start or end.
 *
 * @param {ReadonlyArray<{ x: number; value: string; rank: number; series?: string }>} spots
 * @param {{ say: import("./describe.d.ts").SummaryWords; xLabel: (x: number) => string }} options
 */
function ends(spots, { say, xLabel }) {
  if (spots.length === 0) return [];
  const high = spots.reduce((a, b) => (b.rank > a.rank ? b : a));
  const low = spots.reduce((a, b) => (b.rank < a.rank ? b : a));
  return high.value === low.value
    ? [say.same(high.value)]
    : [
        say.highest(high.value, xLabel(high.x), high.series),
        say.lowest(low.value, xLabel(low.x), low.series),
      ];
}

/** @type {typeof import("./describe.d.ts").describeChart} */
export function describeChart(
  groups,
  { xLabel, yValue, y2Value = yValue, ordered = true, shareAt, words, locale },
) {
  const say = { ...SUMMARY_WORDS, ...words };
  const series = groups
    .filter((group) => !group.hidden && group.ghost === undefined)
    .map((group) => ({
      key: group.key,
      name: String(group.key),
      axis: group.axis ?? "y",
      write: group.axis === "y2" ? y2Value : yValue,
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
  const count = Math.max(...series.map((group) => group.points.length));
  const from = Math.min(...series.map(({ start }) => start.x));
  const to = Math.max(...series.map(({ end }) => end.x));
  const size = say.size(series.length, count, xLabel(from), xLabel(to), locale);

  if (series.length === 1) {
    const [{ points, start, end, write }] = series;
    // Own words for the size may count something else, as bins.
    if (count === 1 && (words?.one || !words?.size)) {
      return say.one(write(start.y), xLabel(start.x), locale);
    }
    const spots = points.map(({ x, y }) => ({ x, value: write(y), rank: y }));
    const said = ends(spots, { say, xLabel });
    if (ordered && said.length > 1) {
      const part = start.y > 0 ? end.y / start.y - 1 : Number.NaN;
      said.unshift(say.change(write(start.y), write(end.y), part, locale));
    }
    return [size, ...said].filter(Boolean).join(" ");
  }

  // Another axis has another unit.
  const main = series.filter(({ axis }) => axis === "y");
  if (!ordered || from === to) {
    /** @type {Map<number, number>} */
    const totals = new Map();
    for (const { points } of main) {
      for (const { x, y } of points) {
        if (y > 0) totals.set(x, (totals.get(x) ?? 0) + y);
      }
    }
    const spots = main.flatMap(({ key, name, points, write }) =>
      points.flatMap(({ x, y }) => {
        if (!shareAt) return [{ x, value: write(y), rank: y, series: name }];
        const value = shareAt(x).get(key);
        const rank = y / (totals.get(x) ?? 1);
        return value === undefined ? [] : [{ x, value, rank, series: name }];
      }),
    );
    return [size, ...ends(spots, { say, xLabel })].filter(Boolean).join(" ");
  }

  const out = [size];
  // A series that stops early has no value to set beside the last ones.
  const last = main.filter(({ end }) => end.x === to);
  if (last.length > 1) {
    const values = last.map(({ key, name, end }) => ({
      name,
      y: end.y,
      value: shareAt?.(to).get(key) ?? yValue(end.y),
    }));
    const largest = values.reduce((a, b) => (b.y > a.y ? b : a));
    if (values.some(({ value }) => value !== largest.value)) {
      out.push(say.largest(largest.name, largest.value));
    }
  }
  const whole = last.filter(({ start }) => start.x === from);
  // The change of an amount doesn't belong beside a share.
  if (!shareAt && whole.length > 1 && whole.every(({ start }) => start.y > 0)) {
    const most = whole
      .map(({ name, start, end }) => ({ name, part: end.y / start.y - 1 }))
      .reduce((a, b) => (Math.abs(b.part) > Math.abs(a.part) ? b : a));
    if (Math.abs(most.part) >= 0.005)
      out.push(say.rose(most.name, most.part, locale));
  }
  // With an axis of its own, a series has no other to be compared with.
  const other = series.filter(({ axis }) => axis === "y2");
  if (main.length > 0 && other.length > 0) {
    for (const members of [main, other]) {
      const [{ name, points, start, end, write }] = members;
      if (members.length === 1 && points.length > 1) {
        out.push(say.alone(name, write(start.y), write(end.y), locale));
      }
    }
  }
  return out.filter(Boolean).join(" ");
}

/** @type {typeof import("./describe.d.ts").describePoints} */
export function describePoints(
  groups,
  { xName, yName, xLabel, yValue, words, locale },
) {
  const say = { ...SUMMARY_WORDS, ...words };
  const x = { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY };
  const y = { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY };
  let series = 0;
  let count = 0;
  for (const group of groups) {
    if (group.hidden || group.ghost !== undefined) continue;
    const before = count;
    for (let i = 0; i < group.xs.length; i++) {
      if (!Number.isFinite(group.xs[i]) || !Number.isFinite(group.ys[i])) {
        continue;
      }
      count += 1;
      x.min = Math.min(x.min, group.xs[i]);
      x.max = Math.max(x.max, group.xs[i]);
      if (group.axis === "y2") continue;
      y.min = Math.min(y.min, group.ys[i]);
      y.max = Math.max(y.max, group.ys[i]);
    }
    if (count > before) series += 1;
  }
  if (count === 0) return "";
  return [
    say.points(series, count, locale),
    say.range(xName, xLabel(x.min), xLabel(x.max)),
    y.min <= y.max && say.range(yName, yValue(y.min), yValue(y.max)),
  ]
    .filter(Boolean)
    .join(" ");
}
