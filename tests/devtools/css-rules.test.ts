import {
  longhandOf,
  specificity,
  substitute,
} from "../../src/devtools/css-rules.js";

describe("specificity", () => {
  it.each([
    ["p", 1],
    [".a.b", 2000],
    ["#a .b > p::before", 1_001_002],
    [":root[theme=g10]", 2000],
    [":where(#a, .b) p", 1],
    [":is(#a, .b) p", 1_000_001],
    [".a:not(.b, p):hover", 3000],
    [String.raw`.w\.5\:hover`, 1000],
  ])("counts %s", (selector, weight) => {
    expect(specificity(selector)).toBe(weight);
  });
});

describe("substitute", () => {
  const values: Record<string, string> = { "--a": "1px", "--b": "2px" };
  const resolve = (name: string) => values[name];

  it.each([
    ["var(--a) var(--b)", "1px 2px"],
    ["calc(var(--a) * 2)", "calc(1px * 2)"],
    ["var(--none, var(--none, var(--b))) 3px", "2px 3px"],
    ["var(--none, rgb(1, 2, 3))", "rgb(1, 2, 3)"],
  ])("replaces the variables of %s", (text, expected) => {
    expect(substitute(text, resolve)).toBe(expected);
  });
});

test("takes a shorthand apart", () => {
  expect(longhandOf("padding-left", "padding", "1px 2px 3px 4px")).toBe("4px");
  expect(longhandOf("row-gap", "row-gap", "5px")).toBe("5px");
});
