import {
  bbands,
  ema as talibEma,
  macd as talibMacd,
  rsi as talibRsi,
  sma as talibSma,
} from "ta-lib";
import {
  bollinger,
  ema,
  macd,
  rsi,
  sma,
} from "../../../src/viz/utils/indicators.js";

const round = (values: ReadonlyArray<number | null>) =>
  values.map((value) => (value === null ? null : Number(value.toFixed(3))));

describe("indicators", () => {
  it("average the last periods, once there are enough", () => {
    expect(sma([1, 2, 6, 4], 3)).toEqual([null, null, 3, 4]);
    expect(ema([1, 2, 6, 4], 3)).toEqual([null, null, 3, 3.5]);
    expect(sma([1, 2], 3)).toEqual([null, null]);
    expect(ema([1, 2], 3)).toEqual([null, null]);
  });

  it("set the band two standard deviations from the average", () => {
    expect(bollinger([2, 4, 4, 6], 2)).toEqual({
      middle: [null, 3, 4, 5],
      upper: [null, 5, 4, 7],
      lower: [null, 1, 4, 3],
    });
  });

  it("weigh gains against losses, from 0 to 100", () => {
    expect(rsi([1, 2, 3, 4], 2)).toEqual([null, null, 100, 100]);
    expect(rsi([4, 3, 2, 1], 2)).toEqual([null, null, 0, 0]);
    // Gains 2 and losses 1 on average, then a loss of 3 smoothed in.
    expect(round(rsi([10, 14, 12, 9], 2))).toEqual([
      null,
      null,
      66.667,
      33.333,
    ]);
  });

  it("keep the strength in the middle while the price stands still", () => {
    expect(rsi([5, 5, 5, 5, 6], 2)).toEqual([null, null, 50, 50, 100]);
  });

  it("start the signal where the difference of the averages starts", () => {
    const out = macd([1, 2, 4, 8, 16, 32], 1, 3, 2);

    expect(out.macd.map((v) => v === null)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(out.signal.map((v) => v === null)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(out.histogram[5]).toBeCloseTo(
      Number(out.macd[5]) - Number(out.signal[5]),
    );
  });
});

/** Closing prices that step up or down by up to 3%, or stand still. */
function walk(start: number, tick: number, still = 0) {
  let seed = 7;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
  let price = start;
  return Array.from({ length: 600 }, () => {
    if (random() >= still) price *= 1 + (random() - 0.5) * 0.06;
    return Number((Math.round(price / tick) * tick).toFixed(8));
  });
}

const stock = walk(60, 0.01);

it("indicators fall back to the usual periods", () => {
  expect(bollinger(stock)).toEqual(bollinger(stock, 20, 2));
  expect(rsi(stock)).toEqual(rsi(stock, 14));
  expect(macd(stock)).toEqual(macd(stock, 12, 26, 9));
});

describe.each([
  ["a stock", stock],
  ["a stock that stands still at first", [...stock].fill(stock[60], 0, 60)],
  ["a stock that seldom trades", walk(2, 0.01, 0.95)],
  ["a penny stock", walk(0.05, 0.001, 0.3)],
  ["a coin worth a fraction of a cent", walk(0.0001, 0.00000001)],
  ["an index in the millions", walk(4_000_000, 1)],
])("indicators match TA-Lib on %s", (_name, prices) => {
  const scale = Math.max(...prices);

  // TA-Lib leaves out the periods before its first value, at `begIdx`.
  function expectSame(
    actual: ReadonlyArray<number | null>,
    expected: Float64Array,
    begIdx: number,
    unit = scale,
  ) {
    expect(actual).toHaveLength(begIdx + expected.length);
    expect(actual.findIndex((value) => value !== null)).toBe(begIdx);
    for (const [i, value] of expected.entries())
      expect(Number(actual[begIdx + i]) / unit).toBeCloseTo(value / unit, 9);
  }

  it.each([2, 5, 9, 20, 50, 200])("simple average of %i", (timePeriod) => {
    const { begIdx, values } = talibSma(prices, { timePeriod });
    expectSame(sma(prices, timePeriod), values, begIdx);
  });

  it.each([2, 5, 9, 20, 50, 200])("exponential average of %i", (timePeriod) => {
    const { begIdx, values } = talibEma(prices, { timePeriod });
    expectSame(ema(prices, timePeriod), values, begIdx);
  });

  it.each([
    [5, 1],
    [10, 1.5],
    [20, 2],
    [50, 3],
  ])("bollinger bands of %i, %d deviations wide", (timePeriod, k) => {
    const band = bollinger(prices, timePeriod, k);
    const expected = bbands(prices, { timePeriod, nbDevUp: k, nbDevDn: k });
    expectSame(band.middle, expected.outMiddleBand, expected.begIdx);
    expectSame(band.upper, expected.outUpperBand, expected.begIdx);
    expectSame(band.lower, expected.outLowerBand, expected.begIdx);
  });

  it.each([2, 7, 14, 21, 50])("relative strength of %i", (timePeriod) => {
    const { begIdx, values } = talibRsi(prices, { timePeriod });
    expectSame(rsi(prices, timePeriod), values, begIdx, 100);
  });

  it.each([
    [12, 26, 9],
    [3, 10, 16],
    [5, 35, 5],
    [8, 17, 9],
  ])("convergence/divergence of %i, %i, %i", (fast, slow, signal) => {
    const out = macd(prices, fast, slow, signal);
    const expected = talibMacd(prices, {
      fastPeriod: fast,
      slowPeriod: slow,
      signalPeriod: signal,
    });
    // TA-Lib starts the fast average later, so the two only meet with time.
    for (let i = 200; i < prices.length; i++) {
      const k = i - expected.begIdx;
      for (const [actual, value] of [
        [out.macd[i], expected.outMacd[k]],
        [out.signal[i], expected.outMacdSignal[k]],
        [out.histogram[i], expected.outMacdHist[k]],
      ])
        expect(Number(actual) / scale).toBeCloseTo(Number(value) / scale, 9);
    }
  });
});
