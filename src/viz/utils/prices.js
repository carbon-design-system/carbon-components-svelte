// @ts-check
// Prices over time, for the charts that draw a candle per period.
import { writeStep } from "../Chart/waterfall-geometry.js";
import { toAccessor } from "./accessor.js";
import { replaceSummary, SUMMARY_WORDS } from "./describe.js";
import { resolveFormat, sameDecimals } from "./format-compact.js";
import { decimalsOf } from "./spread.js";

const PRICES = /** @type {const} */ (["open", "high", "low", "close"]);

/** The names of the prices, so an app can translate them. */
const LABELS = {
  open: "Open",
  high: "High",
  low: "Low",
  close: "Close",
  change: "Change",
};

/** @type {Pick<import("./describe.d.ts").SummaryWords, "size">} */
const WORDS = {
  size: (_series, count, from, to, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "period" : "periods"}, ${from === to ? from : `${from} to ${to}`}.`,
};

/** @param {number | null | undefined} value */
function toNumber(value) {
  return value === null || value === undefined ? Number.NaN : Number(value);
}

/**
 * The periods with all four prices, in the order they come up. Of two rows
 * for one period the last counts, as when a price is still moving.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {Record<"open" | "high" | "low" | "close", import("./accessor.d.ts").Accessor<T, number | null | undefined>> & { x: import("./accessor.d.ts").Accessor<T, string | number>; volume?: import("./accessor.d.ts").Accessor<T, number | null | undefined> }} options
 * @returns {import("./prices.d.ts").PricePeriod<T>[]}
 */
export function readPeriods(rows, options) {
  const periodOf = toAccessor(options.x);
  const readers = PRICES.map((price) => toAccessor(options[price]));
  const volumeOf =
    options.volume === undefined ? undefined : toAccessor(options.volume);
  /** @type {Map<string, import("./prices.d.ts").PricePeriod<T>>} */
  const periods = new Map();
  rows.forEach((row, i) => {
    const [open, high, low, close] = readers.map((read) =>
      toNumber(read(row, i)),
    );
    if (![open, high, low, close].every(Number.isFinite)) return;
    const volume = toNumber(volumeOf?.(row, i));
    const x = String(periodOf(row, i));
    periods.set(x, {
      x,
      open,
      high: Math.max(open, high, close),
      low: Math.min(open, low, close),
      close,
      volume: Number.isFinite(volume) ? volume : null,
      datum: row,
    });
  });
  return [...periods.values()];
}

/**
 * What a `Chart` needs to know about the periods: a row per price, and the
 * props that name, color and write them.
 *
 * @template T
 * @param {ReadonlyArray<import("./prices.d.ts").PricePeriod<T>>} periods
 * @param {import("./prices.d.ts").PriceOptions} options
 * @returns {import("./prices.d.ts").Prices<T>}
 */
export function describePrices(
  periods,
  { priceLabels, yFormat, locale, summary },
) {
  const labels = { ...LABELS, ...priceLabels };
  const names = PRICES.map((price) => labels[price]);
  const digits = decimalsOf(
    periods.flatMap((period) => PRICES.map((price) => period[price])),
  );
  const format = yFormat ?? { maximumFractionDigits: Math.max(2, digits) };
  // A currency has decimals of its own.
  const isCurrency =
    typeof yFormat === "object" && yFormat.style === "currency";
  const write = resolveFormat(
    isCurrency ? yFormat : sameDecimals(yFormat, digits),
    locale,
  );
  return {
    rows: periods.flatMap((period) =>
      PRICES.map((price) => ({
        x: period.x,
        series: labels[price],
        value: period[price],
        datum: period.datum,
      })),
    ),
    colors: Object.fromEntries(names.map((name) => [name, "neutral"])),
    labels,
    names,
    format,
    write,
    changes: new Map(
      periods.map(({ x, open, close }) => [
        x,
        writeStep(close - open, write, { signed: true }),
      ]),
    ),
    pointOf(wanted) {
      const index = periods.findIndex(({ x }) => x === wanted);
      return index < 0
        ? null
        : { series: labels.open, index, key: periods[index].x };
    },
    summary: priceWords(periods, {
      write,
      locale,
      words: { ...SUMMARY_WORDS, ...WORDS, ...summary },
    }),
  };
}

/**
 * The first and the last closing price, then the highest and the lowest of
 * all.
 *
 * @param {ReadonlyArray<import("./prices.d.ts").PricePeriod>} periods
 * @param {{ write: (value: number) => string; locale: string | undefined; words: import("./describe.d.ts").SummaryWords }} options
 */
function priceWords(periods, { write, locale, words }) {
  if (periods.length === 0) return words;
  const first = periods[0].close;
  const last = periods[periods.length - 1].close;
  const high = periods.reduce((a, b) => (b.high > a.high ? b : a));
  const low = periods.reduce((a, b) => (b.low < a.low ? b : a));
  return replaceSummary(words, [
    periods.length > 1 &&
      words.change(
        write(first),
        write(last),
        first > 0 ? last / first - 1 : Number.NaN,
        locale,
      ),
    words.highest(write(high.high), high.x),
    words.lowest(write(low.low), low.x),
  ]);
}

/**
 * What an event says about a period. The price that the keys are on is a
 * detail of the chart.
 *
 * @template T
 * @param {import("./prices.d.ts").PriceRow<T>} row
 * @returns {import("./prices.d.ts").PricePick<T>}
 */
export function pickPeriod({ x, datum }) {
  return { period: x, datum };
}
