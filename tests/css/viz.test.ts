// @vitest-environment node
import { parseRules } from "crassus";
import { onColor } from "../../src/viz/utils/tokens.js";
import { compileEntry, resolveTokens } from "./compile";
import { contrast, THEMES, themeTokens } from "./helpers";

const PREFIX = "--cds-viz-";

/** `--cds-viz-*` declarations of the unconditional rules for `selector`. */
function vizTokens(css: string, selector: string) {
  const decls = parseRules(css)
    .filter((rule) => rule.selector === selector && rule.context === "")
    .flatMap((rule) => [...rule.decls]);
  return new Map(
    decls
      .filter(([prop]) => prop.startsWith(PREFIX))
      .map(([prop, value]) => [prop, value.toString()]),
  );
}

describe("viz stylesheets", () => {
  it("keeps the viz tokens and rules out of all.css", async () => {
    const css = await compileEntry("all.scss");
    expect(css).not.toContain(PREFIX);
    expect(css).not.toContain(".bx--viz-");
  }, 30_000);

  it("gives each theme zone the tokens of a page in its theme", async () => {
    const css = await compileEntry("viz.scss");
    for (const theme of THEMES) {
      const page = new Map([
        ...vizTokens(css, ":root"),
        ...vizTokens(css, `:root[theme=${theme}]`),
      ]);
      expect(
        Object.fromEntries(vizTokens(css, `.bx--${theme}`)),
        theme,
      ).toEqual(Object.fromEntries(page));
    }
  }, 30_000);

  it("viz-<theme>.css declares what viz.css does for its theme", async () => {
    const css = await compileEntry("viz.scss");
    const sheets = await Promise.all(
      THEMES.map((theme) => compileEntry(`viz-${theme}.scss`)),
    );
    for (const [i, theme] of THEMES.entries()) {
      expect(Object.fromEntries(vizTokens(sheets[i], ":root")), theme).toEqual(
        Object.fromEntries(vizTokens(css, `.bx--${theme}`)),
      );
    }
  }, 30_000);

  it.each(THEMES)(
    "text on every color has 4.5:1 or better in %s",
    async (theme) => {
      const core = (await themeTokens()).themes[theme];
      const declared = vizTokens(
        await compileEntry("viz.scss"),
        `.bx--${theme}`,
      );
      const tokens = new Map([...Object.entries(core), ...declared]);
      const colors = [...declared.keys()]
        .map((name) => name.slice(PREFIX.length))
        .filter((name) => !name.startsWith("on-"));
      expect(colors).toHaveLength(14 + 51 + 4 * 11 + 2 * 17 + 7);

      const failing = colors.flatMap((name) => {
        const text = onColor(`var(${PREFIX}${name})`) ?? "";
        const ratio = contrast(
          resolveTokens(`var(${PREFIX}${name})`, tokens),
          resolveTokens(text, tokens),
        );
        return ratio < 4.5 ? [`${name}: ${ratio.toFixed(2)}`] : [];
      });
      expect(failing).toEqual([]);
    },
    30_000,
  );

  it.each(THEMES)(
    "the muted color is quieter than neutral and has 3:1 or better in %s",
    async (theme) => {
      const core = (await themeTokens()).themes[theme];
      const declared = vizTokens(
        await compileEntry("viz.scss"),
        `.bx--${theme}`,
      );
      const tokens = new Map([...Object.entries(core), ...declared]);
      const ratio = (color: string, surface: string) =>
        contrast(
          resolveTokens(`var(${PREFIX}${color})`, tokens),
          resolveTokens(`var(--cds-${surface})`, tokens),
        );

      for (const surface of ["background", "layer"]) {
        const muted = ratio("muted", surface);
        expect(muted, surface).toBeGreaterThanOrEqual(3);
        expect(muted, surface).toBeLessThan(ratio("neutral", surface));
      }
    },
    30_000,
  );
});
