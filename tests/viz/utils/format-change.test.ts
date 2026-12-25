// @vitest-environment node
import { formatChange } from "../../../src/viz/utils/format-change.js";

describe("formatChange", () => {
  it.each([
    [-5, {}, "\u22125"],
    [-0.3, { locale: "tr", percent: "literal" }, "\u2212%0,3"],
    [-0.3, { locale: "ar-EG", percent: "literal" }, "\u061c\u2212٠٫٣٪\u061c"],
    [
      -5,
      { formatOptions: { style: "currency", currency: "USD" } },
      "\u2212$5.00",
    ],
    [-90, { format: (n: number) => `${n} s` }, "\u221290 s"],
    // A hyphen that isn't the sign stays.
    [-5, { format: () => "p-5" }, "p-5"],
    [5, { format: () => "1-2" }, "+1-2"],
  ] as const)("writes %d with %o as %s", (value, options, text) => {
    expect(formatChange(value, options)).toBe(text);
  });
});
