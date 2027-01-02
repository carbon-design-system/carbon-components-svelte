// @vitest-environment node
import { parseRules } from "crassus";
import { compileEntry } from "./compile";

/** What `:root` declares on paper. */
async function onPaper(entry: string) {
  const rules = parseRules(await compileEntry(entry));
  return Object.fromEntries(
    rules
      .filter(
        ({ selector, context }) =>
          selector === ":root" &&
          (context === "" || context === "@media print"),
      )
      .flatMap(({ decls }) => [...decls])
      .map(([name, value]) => [name, value.toString()]),
  );
}

const SHEETS = ["", "viz-", "syntax-tokens-"];

describe("printing a dark theme", () => {
  it.each(
    ["g80", "g90", "g100"].flatMap((theme) =>
      SHEETS.map((sheet) => ({ sheet, theme })),
    ),
  )(
    "$sheet$theme.css prints White's tokens",
    async ({ sheet, theme }) => {
      const [dark, white] = await Promise.all([
        onPaper(`${sheet}${theme}.scss`),
        onPaper(`${sheet}white.scss`),
      ]);
      expect(Object.keys(white).length).toBeGreaterThan(50);
      expect(dark).toEqual(white);
    },
    60_000,
  );
});
