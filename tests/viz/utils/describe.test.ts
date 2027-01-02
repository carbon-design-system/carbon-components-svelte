import {
  describeChart,
  describePoints,
} from "../../../src/viz/utils/describe.js";

const line = (key: string, ...ys: number[]) => ({
  key,
  xs: ys.map((_, i) => i),
  ys,
});
const say = (locale: string, ...groups: ReturnType<typeof line>[]) =>
  describeChart(groups, { xLabel: String, yValue: String, locale });

describe("describeChart", () => {
  test.each([
    ["en-US", "up 11%", "down 1,204%"],
    ["de-DE", "up 11\u00a0%", "down 1.204\u00a0%"],
    [
      "ar-EG",
      "up \u0661\u0661\u066a\u061c",
      "down \u0661\u066c\u0662\u0660\u0664\u066a\u061c",
    ],
  ])("writes how much a value changed as %s does", (locale, up, down) => {
    expect(say(locale, line("Oslo", 100, 111))).toContain(`, ${up}.`);
    expect(
      say(locale, line("Oslo", 100, 111), line("Bergen", 100, -1104)),
    ).toContain(`Changed most: Bergen, ${down}.`);
  });

  const sayEnglish = (
    ...groups: Parameters<typeof describeChart>[0][number][]
  ) => describeChart(groups, { xLabel: String, yValue: String, locale: "en" });

  test.each([
    ["rises from below zero", [-12, -3, 15], "From -12 to 15."],
    ["falls further below it", [-12, -20, -30], "From -12 to -30."],
  ])("gives no percent when a value %s", (_, ys, sentence) => {
    expect(sayEnglish(line("Profit", ...ys))).toContain(` ${sentence} `);
  });

  test("names no largest change when a series starts at or below zero", () => {
    expect(sayEnglish(line("North", -12, 90), line("South", 100, 110))).toBe(
      "2 series, 2 points, 0 to 1. Largest at the end: South, 110.",
    );
  });

  test("compares only the series that reach the end", () => {
    const old = line("Q1", 100, 60, 41);
    const young = line("Q2", 100, 68);

    expect(sayEnglish(young, old)).toBe("2 series, 3 points, 0 to 2.");
    expect(sayEnglish(young, old, line("Q0", 100, 50, 45))).toBe(
      "3 series, 3 points, 0 to 2. Largest at the end: Q0, 45. Changed most: Q1, down 59%.",
    );
  });

  test("compares no change over a shorter time", () => {
    const late = { key: "New", xs: [1, 2], ys: [1, 50] };

    expect(
      sayEnglish(line("Oslo", 100, 90, 120), line("Bergen", 80, 80, 82), late),
    ).toContain("Changed most: Oslo, up 20%.");
  });

  test("counts and compares no prior period", () => {
    const prior = { ...line("Revenue (prior)", 90, 95), ghost: "Revenue" };

    expect(sayEnglish(line("Revenue", 10, 20), prior)).toBe(
      "2 points, 0 to 1. From 10 to 20, up 100%. Highest: 20, 1. Lowest: 10, 0.",
    );
  });

  test("compares no values of two units", () => {
    const margin = { ...line("Margin", 1, 900), axis: "y2" as const };

    expect(sayEnglish(line("Revenue", 10, 20), margin)).toBe(
      "2 series, 2 points, 0 to 1. Revenue: from 10 to 20. Margin: from 1 to 900.",
    );
    expect(
      sayEnglish(line("Revenue", 10, 20), line("Cost", 10, 12), margin),
    ).toBe(
      "3 series, 2 points, 0 to 1. Largest at the end: Revenue, 20. Changed most: Revenue, up 100%. Margin: from 1 to 900.",
    );
  });

  const sayNames = (...groups: ReturnType<typeof line>[]) =>
    describeChart(groups, {
      xLabel: (x) => ["Web", "Data", "Ops"][x],
      yValue: String,
      ordered: false,
      locale: "en",
    });

  test("writes a value of the second axis in its own unit", () => {
    expect(
      describeChart(
        [
          line("Revenue", 10, 20),
          { ...line("Margin", 12, 18), axis: "y2" as const },
        ],
        { xLabel: String, yValue: (y) => `$${y}`, y2Value: (y) => `${y}%` },
      ),
    ).toContain("Revenue: from $10 to $20. Margin: from 12% to 18%.");
  });

  test("says a single value once", () => {
    expect(sayEnglish(line("Oslo", 5))).toBe("1 point, 0: 5.");
    expect(
      describeChart([line("Oslo", 5)], {
        xLabel: String,
        yValue: String,
        words: { size: (_, points) => `${points} bin.` },
      }),
    ).toBe("1 bin. All 5.");
  });

  test("says values that are all the same once", () => {
    expect(sayEnglish(line("Oslo", 5, 5, 5))).toBe("3 points, 0 to 2. All 5.");
    expect(sayEnglish(line("Oslo", 5, 5), line("Bergen", 5, 5))).toBe(
      "2 series, 2 points, 0 to 1.",
    );
  });

  test("names the series of the highest and the lowest of names", () => {
    expect(sayNames(line("2025", 62, 71, 50), line("2026", 78, 65, 55))).toBe(
      "2 series, 3 points, Web to Ops. Highest: 78, 2026, Web. Lowest: 50, 2025, Ops.",
    );
  });

  test("compares the series of a single moment by their values", () => {
    expect(sayEnglish(line("Oslo", 5), line("Bergen", 8))).toBe(
      "2 series, 1 point, 0. Highest: 8, Bergen, 0. Lowest: 5, Oslo, 0.",
    );
  });
});

describe("describePoints", () => {
  const axes = {
    xName: "Height",
    yName: "Weight",
    xLabel: String,
    yValue: String,
    locale: "en-US",
  };

  test("says how far the points reach along both axes", () => {
    const xs = Array.from({ length: 1204 }, (_, i) => i);
    expect(
      describePoints(
        [
          { key: "a", xs, ys: xs.map((x) => x * 2) },
          { key: "b", xs: [-4, 9000], ys: [7, Number.NaN] },
          { key: "c", xs: [-90], ys: [1], hidden: true },
        ],
        axes,
      ),
    ).toBe("2 series, 1,205 points. Height: -4 to 1203. Weight: 0 to 2406.");
  });

  test("says a single point's values once", () => {
    expect(describePoints([{ key: "a", xs: [2], ys: [3] }], axes)).toBe(
      "1 point. Height: 2. Weight: 3.",
    );
  });
});
