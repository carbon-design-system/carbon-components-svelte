import { readNumber } from "carbon-components-svelte/utils/read-number.js";

const english = { group: ",", decimal: ".", words: ["€", "EUR", "$", "kr."] };
const german = { ...english, group: ".", decimal: "," };
const french = { ...english, group: "\u202f", decimal: "," };

describe("readNumber", () => {
  it.each<[text: string, value: number]>([
    ["1,234.56", 1234.56],
    ["1.234,56", 1234.56],
    ["1 234,56", 1234.56],
    ["1\u202f234,56", 1234.56],
    ["1'234.50", 1234.5],
    ["1’234’567", 1234567],
    ["1.234.567", 1234567],
    ["12,34,567.50", 1234567.5],
    ["١٬٢٣٤٫٥٠", 1234.5],
    ["4，800", 4800],
    ["1234,56", 1234.56],
    ["1234,567", 1234.567],
    ["0,750", 0.75],
    [".5", 0.5],
    ["5.", 5],
    ["+5", 5],
    ["€1,234.56", 1234.56],
    ["EUR 1 234,56", 1234.56],
    ["€1,234.56 EUR", 1234.56],
    ["1.234,50 kr.", 1234.5],
    ["(12.50)", -12.5],
    ["(€12.50)", -12.5],
    ["−12.50", -12.5],
    ["-€12.50", -12.5],
    ["€-12.50", -12.5],
    ["12.50-", -12.5],
  ])("reads %j", (text, value) => {
    expect(readNumber(text, english)).toBe(value);
  });

  it.each([
    "",
    "-",
    "€",
    "abc",
    "1.5k",
    "A$12.50",
    "1,23,45",
    "1.234,567,890",
    "1.23'45",
    "12\t50",
    "12€50",
    "2026-12-14",
    "12.50²",
  ])("doesn't read %j", (text) => {
    expect(readNumber(text, english)).toBeNull();
  });

  it("lets the locale decide on one mark with three digits after it", () => {
    expect(readNumber("1.234", english)).toBe(1.234);
    expect(readNumber("1.234", german)).toBe(1234);
    expect(readNumber("1,234", german)).toBe(1.234);
  });

  it("doesn't read more decimals than `digits`", () => {
    const euro = { ...english, digits: 2 };
    expect(readNumber("48.20", euro)).toBe(48.2);
    expect(readNumber("48.200", euro)).toBeNull();
    expect(readNumber("48.200", { ...german, digits: 2 })).toBe(48200);
    expect(readNumber("48.2", { ...english, digits: 0 })).toBeNull();
  });

  it.each<[text: string, digits: number, value: number | null]>([
    ["5,000.00", 0, 5000],
    ["10.00", 0, 10],
    ["1,234.560", 2, 1234.56],
    ["0.200", 2, 0.2],
    ["10.000", 2, null],
    ["10.000", 0, null],
    ["1,234.561", 2, null],
  ])("reads %j with %i decimals as %j", (text, digits, value) => {
    expect(readNumber(text, { ...english, digits })).toBe(value);
  });

  it("doesn't guess an amount with a mark the locale doesn't use", () => {
    expect(readNumber("1.234", { ...french, digits: 3 })).toBeNull();
    expect(readNumber("1,234", { ...french, digits: 3 })).toBe(1.234);
  });

  it("reads a percent as a ratio, without a rounding error", () => {
    const percent = { ...english, words: ["%"], percent: true };
    expect(readNumber("12,3 %", percent)).toBe(0.123);
  });
});
