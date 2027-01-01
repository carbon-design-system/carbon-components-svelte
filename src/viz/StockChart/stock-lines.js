// @ts-check
// What `StockChart` computes from the closing prices.
import { bollinger, ema, macd, rsi, sma } from "../utils/indicators.js";

/** @typedef {import("./stock-lines.d.ts").OverlayLine} OverlayLine */

/**
 * @param {ReadonlyArray<number>} closes
 * @param {ReadonlyArray<import("./stock-lines.d.ts").StockOverlay>} overlays
 * @param {import("./stock-lines.d.ts").StockWords} words
 * @returns {OverlayLine[]}
 */
export function overlayLines(closes, overlays, words) {
  return overlays.flatMap((overlay, i) => {
    const { type, period = 20, color = i + 1 } = overlay;
    if (type !== "bollinger") {
      const average = type === "ema" ? ema : sma;
      const key = overlay.label ?? `${type.toUpperCase()} ${period}`;
      return [{ key, values: average(closes, period), color }];
    }
    const key = overlay.label ?? `BB ${period}`;
    const band = bollinger(closes, period);
    return [
      { key, values: band.middle, color },
      {
        key: `${key}, ${words.upper}`,
        values: band.upper,
        color,
        around: key,
      },
      {
        key: `${key}, ${words.lower}`,
        values: band.lower,
        color,
        around: key,
      },
    ];
  });
}

/**
 * @param {ReadonlyArray<import("../utils/prices.d.ts").PricePeriod>} periods
 * @param {ReadonlyArray<import("./stock-lines.d.ts").StockIndicator>} indicators
 * @param {import("./stock-lines.d.ts").StockWords} words
 * @returns {import("./stock-lines.d.ts").StockPane[]}
 */
export function indicatorPanes(periods, indicators, words) {
  const closes = periods.map((period) => period.close);
  /** @param {Record<string, ReadonlyArray<number | null>>} series */
  const rowsOf = (series) =>
    Object.entries(series).flatMap(([name, values]) =>
      periods.map(({ x, datum }, i) => ({
        x,
        series: name,
        value: values[i],
        datum,
      })),
    );
  return indicators.map((indicator, index) => {
    if (indicator.type === "rsi") {
      const { period = 14, color = "interactive" } = indicator;
      const title = indicator.label ?? `RSI ${period}`;
      return {
        index,
        type: "rsi",
        title,
        lines: [title],
        bars: [],
        colors: { [title]: color },
        yDomain: [0, 100],
        rows: rowsOf({ [title]: rsi(closes, period) }),
      };
    }
    const {
      fast = 12,
      slow = 26,
      signal = 9,
      color = "interactive",
      signalColor = 1,
    } = indicator;
    const title = indicator.label ?? `MACD ${fast}, ${slow}, ${signal}`;
    // The title has the periods, so the legend and the tooltip needn't.
    const line = indicator.label ?? "MACD";
    const out = macd(closes, fast, slow, signal);
    return {
      index,
      type: "macd",
      title,
      lines: [line, words.signal],
      bars: [words.histogram],
      colors: {
        [line]: color,
        [words.signal]: signalColor,
        [words.histogram]: "neutral",
      },
      yDomain: "nice",
      rows: rowsOf({
        [line]: out.macd,
        [words.signal]: out.signal,
        [words.histogram]: out.histogram,
      }),
    };
  });
}

/**
 * @param {ReadonlyArray<string | number>} hidden
 * @param {ReadonlyArray<OverlayLine>} lines
 */
export function hiddenLines(hidden, lines) {
  const next = lines
    .filter((line) => hidden.includes(line.around ?? line.key))
    .map((line) => line.key);
  const isSame =
    next.length === hidden.length && next.every((key) => hidden.includes(key));
  return isSame ? hidden : next;
}
