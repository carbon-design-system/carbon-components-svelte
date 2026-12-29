// @vitest-environment node
import { parseRules } from "crassus";
import carbon from "../../scripts/lib/carbon-v11.json";
import { contrastRatio } from "../../src/utils/color-contrast.js";
import { compileEntry, compileResolved } from "./compile";

const THEMES = ["white", "g10", "g80", "g90", "g100"] as const;
/** Tokens that mark the text and leave its color. */
const MARKS = [
  "link",
  "url",
  "strikethrough",
  "invalid",
  "inserted",
  "deleted",
];

/** Declarations of the unconditional rules for `selector`. */
function declarations(css: string, selector: string) {
  return Object.fromEntries(
    parseRules(css)
      .filter((rule) => rule.selector === selector && rule.context === "")
      .flatMap((rule) => [...rule.decls])
      .map(([prop, value]) => [prop, value.toString()]),
  );
}

describe("syntax stylesheets", () => {
  it("keeps the syntax tokens and rules out of all.css", async () => {
    const css = await compileEntry("all.scss");
    expect(css).not.toContain("--cds-syntax-");
    expect(css).not.toContain(".tok-");
  }, 30_000);

  it("declares each of Carbon's syntax tokens", async () => {
    const root = declarations(
      await compileEntry("syntax-tokens.scss"),
      ":root",
    );
    const names = Object.keys(root).filter((prop) =>
      prop.startsWith("--cds-syntax-"),
    );
    expect(names.sort()).toEqual(
      Object.keys(carbon.syntax)
        .map((name) => `--cds-syntax-${name}`)
        .sort(),
    );
  }, 30_000);

  // A ThemeZone takes its theme's full set, whatever page it sits on.
  it("gives a page, a zone and a static sheet the same set", async () => {
    const css = await compileEntry("syntax-tokens.scss");
    const sheets = await Promise.all(
      THEMES.map((theme) => compileEntry(`syntax-tokens-${theme}.scss`)),
    );
    for (const [i, theme] of THEMES.entries()) {
      const zone = declarations(css, `.bx--${theme}`);
      expect(zone, theme).toEqual({
        ...declarations(css, ":root"),
        ...declarations(css, `:root[theme=${theme}]`),
      });
      expect(declarations(sheets[i], ":root"), theme).toEqual(zone);
    }
  }, 60_000);

  it("keeps every token readable on whatever is behind it", async () => {
    const sheets = await Promise.all(
      THEMES.flatMap((theme) => [
        compileResolved(`${theme}.scss`),
        compileEntry(`syntax-tokens-${theme}.scss`),
      ]),
    );
    for (const [i, theme] of THEMES.entries()) {
      const snippet = parseRules(sheets[i * 2])
        .find(
          (rule) =>
            rule.selector === ".bx--snippet--multi" &&
            rule.context === "" &&
            rule.decls.has("background-color"),
        )
        ?.decls.get("background-color")
        ?.toString()
        .replace(/^var\(--cds-[\w-]+,\s*(.+)\)$/, "$1");
      const tokens = Object.entries(declarations(sheets[i * 2 + 1], ":root"));
      const grounds = tokens.filter(([prop]) => prop.startsWith("--ccs-code-"));
      const failing = tokens
        .filter(
          ([prop]) =>
            prop.startsWith("--cds-syntax-") &&
            !MARKS.includes(prop.slice("--cds-syntax-".length)),
        )
        .flatMap(([prop, color]) =>
          [["snippet", snippet ?? ""], ...grounds].flatMap(
            ([ground, behind]) => {
              const ratio = contrastRatio(color, behind) ?? 0;
              return ratio < 4.5 ? [`${prop} on ${ground}: ${ratio}`] : [];
            },
          ),
        );
      expect(failing, theme).toEqual([]);
    }
  }, 120_000);

  it("syntax.css reads every token through its custom property", async () => {
    const css = await compileEntry("syntax.scss");
    const rules = parseRules(css);
    for (const name of Object.keys(carbon.syntax)) {
      // An unscoped `::highlight()` would be tested against every element on
      // the page.
      for (const selector of [
        `.tok-${name}`,
        `[data-ccs-highlight]::highlight(syntax-${name})`,
        `[data-ccs-highlight] ::highlight(syntax-${name})`,
      ]) {
        const values = rules
          .filter((rule) => rule.selector === selector)
          .flatMap((rule) => [...rule.decls.values()].map(String));
        expect(values.join(" "), selector).toContain(
          `var(--cds-syntax-${name})`,
        );
      }
    }
    // No theme values: the same sheet serves every theme.
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  }, 30_000);
});
