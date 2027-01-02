import { describeChart } from "../../../src/viz/utils/describe.js";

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
      "2 series, 2 points, 0 to 1.",
    );
    expect(
      sayEnglish(line("Revenue", 10, 20), line("Cost", 10, 12), margin),
    ).toBe(
      "3 series, 2 points, 0 to 1. Largest at the end: Revenue, 20. Changed most: Revenue, up 100%.",
    );
  });
});
