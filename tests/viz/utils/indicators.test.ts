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

  it("keep a price that stands still in the middle", () => {
    expect(rsi([5, 5, 5, 5], 2)).toEqual([null, null, 50, 50]);
    expect(rsi([5, 5, 5, 6], 2)).toEqual([null, null, 50, 100]);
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
