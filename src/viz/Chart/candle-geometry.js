// @ts-check
// Candle geometry for the `ChartCandles` mark, kept out of the component so a
// test can count how often it runs.

/**
 * One candle per entry whose category is on the x scale: a wick from the low
 * to the high and a body from the open to the close. Of two for one category
 * the last counts.
 *
 * @param {ReadonlyArray<import("./candle-geometry.d.ts").CandleInput>} candles
 * @param {import("./model.js").ChartScales} scales
 * @param {{ padding?: number; maxBodyWidth?: number }} [options]
 * @returns {import("./candle-geometry.d.ts").CandleShape[]}
 */
export function buildCandles(candles, scales, options = {}) {
  const { padding = 0.3, maxBodyWidth = 24 } = options;
  const step = scales.step;
  if (!step) return [];
  const width = Math.max(1, Math.min(maxBodyWidth, step * (1 - padding)));
  const slots = new Map(scales.categories.map((name, slot) => [name, slot]));

  /** @type {Map<string, import("./candle-geometry.d.ts").CandleShape>} */
  const shapes = new Map();
  for (const candle of candles) {
    const key = String(candle.x);
    const slot = slots.get(key);
    if (slot === undefined) continue;
    const [open, high, low, close] = [
      candle.open,
      candle.high,
      candle.low,
      candle.close,
    ].map((price) => scales.y.map(price));
    if (![open, high, low, close].every(Number.isFinite)) continue;
    shapes.set(key, {
      key,
      slot,
      center: scales.x.map(slot),
      width,
      bodyStart: Math.min(open, close),
      // A price that ended where it began still shows a line.
      bodyLength: Math.max(Math.abs(close - open), 1),
      wickLow: low,
      wickHigh: high,
      direction:
        candle.close > candle.open ? 1 : candle.close < candle.open ? -1 : 0,
    });
  }
  return [...shapes.values()];
}
