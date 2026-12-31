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

const moving = Array.from({ length: 400 }, (_, i) =>
  Number((24 + Math.sin(i / 9) * 3 + (((i * 37) % 41) - 20) / 20).toFixed(2)),
);

describe.each([
  ["prices that move from the first day", moving],
  ["prices that stand still at first", [...moving].fill(24.1, 0, 30)],
])("indicators match TA-Lib on %s", (_name, prices) => {
  // TA-Lib leaves out the periods before its first value, at `begIdx`.
  function expectSame(
    actual: ReadonlyArray<number | null>,
    expected: Float64Array,
    begIdx: number,
  ) {
    expect(actual).toHaveLength(begIdx + expected.length);
    expect(actual.slice(0, begIdx).every((value) => value === null)).toBe(true);
    for (const [i, value] of expected.entries())
      expect(actual[begIdx + i]).toBeCloseTo(value, 8);
  }

  it("simple average", () => {
    const { begIdx, values } = talibSma(prices, { timePeriod: 20 });
    expectSame(sma(prices, 20), values, begIdx);
  });

  it("exponential average", () => {
    const { begIdx, values } = talibEma(prices, { timePeriod: 20 });
    expectSame(ema(prices, 20), values, begIdx);
  });

  it("bollinger bands", () => {
    const band = bollinger(prices);
    const expected = bbands(prices, { timePeriod: 20, nbDevUp: 2, nbDevDn: 2 });
    expectSame(band.middle, expected.outMiddleBand, expected.begIdx);
    expectSame(band.upper, expected.outUpperBand, expected.begIdx);
    expectSame(band.lower, expected.outLowerBand, expected.begIdx);
  });

  it("relative strength", () => {
    const { begIdx, values } = talibRsi(prices, { timePeriod: 14 });
    expectSame(rsi(prices), values, begIdx);
  });

  // TA-Lib starts the fast average later, so the two only meet with time.
  it("convergence/divergence, once the start has faded", () => {
    const out = macd(prices);
    const expected = talibMacd(prices, {
      fastPeriod: 12,
      slowPeriod: 26,
      signalPeriod: 9,
    });
    for (let i = 200; i < prices.length; i++) {
      const k = i - expected.begIdx;
      expect(out.macd[i]).toBeCloseTo(expected.outMacd[k], 8);
      expect(out.signal[i]).toBeCloseTo(expected.outMacdSignal[k], 8);
      expect(out.histogram[i]).toBeCloseTo(expected.outMacdHist[k], 8);
    }
  });
});
