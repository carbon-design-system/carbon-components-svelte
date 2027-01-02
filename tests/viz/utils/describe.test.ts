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
});
